const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { getIceServers, hasTurn } = require('./iceServers');
const { sendMail } = require('./mailer');
const rateLimit = require('express-rate-limit');
const { createUserStore } = require('./userStore');
const { createAuthRouter } = require('./auth');

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy; needed for per-IP rate limits
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_change_me';
if (!process.env.JWT_SECRET) console.warn('[Auth] JWT_SECRET is not set. Using an insecure development secret.');

// Set up Mail Transporter (Reads from .env, or falls back to Ethereal sandbox test account)
let mailTransporter;

const initMail = async () => {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const isGmail = (process.env.SMTP_HOST || 'smtp.gmail.com').includes('gmail');
    const cleanPass = process.env.SMTP_PASS.replace(/\s+/g, '');
    // Short timeouts: on hosts that block SMTP (like Render free) we fail fast instead of hanging.
    const timeouts = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 };
    const transporterConfig = isGmail ? {
      ...timeouts,
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: cleanPass
      }
    } : {
      ...timeouts,
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: parseInt(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: cleanPass
      },
      tls: {
        rejectUnauthorized: false
      }
    };

    mailTransporter = nodemailer.createTransport(transporterConfig);
    
    mailTransporter.verify((error) => {
      if (error) {
        console.error(`[Mail Server] SMTP verification failed for ${process.env.SMTP_USER}:`, error);
      } else {
        console.log(`[Mail Server] SMTP connection verified successfully for ${process.env.SMTP_USER}!`);
      }
    });
    console.log(`[Mail Server] Configured SMTP mail server for: ${process.env.SMTP_USER}`);
  } else {
    try {
      const testAccount = await nodemailer.createTestAccount();
      mailTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        },
        tls: {
          rejectUnauthorized: false
        }
      });
      console.log(`[Mail Server] Configured Ethereal testing SMTP mail server (User: ${testAccount.user}).`);
    } catch (err) {
      console.error('[Mail Server] Failed to initialize fallback mail server', err);
    }
  }
};
initMail();

const meetings = [];
const activeRooms = {}; // roomId -> Set of socketIds

// Users: MongoDB when MONGODB_URI is set, otherwise a local JSON file.
const storePromise = createUserStore({ uri: process.env.MONGODB_URI, file: path.join(__dirname, 'users.json') });

// Limit sign-in / sign-up attempts per IP to slow down password guessing and spam.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

const { router: authRouter } = createAuthRouter({
  getStore: () => storePromise,
  jwtSecret: JWT_SECRET,
  // Email OTP verification on sign-up. Off by default; set OTP_ENABLED=true to require it.
  otpEnabled: process.env.OTP_ENABLED === 'true',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  sendMail: (msg) => sendMail({ ...msg, transporter: mailTransporter }),
  rateLimiter: authLimiter
});
app.use('/api/auth', authRouter);

// Meeting endpoints
app.post('/api/meetings/create', (req, res) => {
  const { title, description, password, isPrivate } = req.body;
  const id = Math.random().toString(36).substr(2, 9); // e.g. "abc-defg-hij" formatted as meeting code
  const code = `${id.slice(0,3)}-${id.slice(3,7)}-${id.slice(7)}`;
  const newMeeting = {
    id: code,
    title: title || 'Instant Meeting',
    description: description || '',
    password: password || '',
    isPrivate: !!isPrivate,
    createdAt: new Date().toISOString(),
    participants: []
  };
  meetings.push(newMeeting);
  res.json(newMeeting);
});

// AI Mock Summaries
app.get('/api/meetings/:id/summary', (req, res) => {
  res.json({
    meetingId: req.params.id,
    transcript: [
      { speaker: 'Jane Doe', text: 'Welcome everyone to the MeetX project sync.' },
      { speaker: 'John Smith', text: 'I completed the WebRTC signaling layer setup.' },
      { speaker: 'Alex Chen', text: 'Excellent. I will wrap up the collaborative whiteboard UI tomorrow.' }
    ],
    summary: 'The team aligned on the progress of the MeetX platform. WebRTC signaling has been successfully integrated, and whiteboard features are currently being finalized.',
    actionItems: [
      { owner: 'Alex Chen', task: 'Complete the collaborative whiteboard UI by tomorrow.' },
      { owner: 'Jane Doe', task: 'Prepare testing scenarios for cross-browser WebRTC testing.' }
    ],
    highlights: ['WebRTC signaling functional', 'Whiteboard progress on-track'],
    productivityScore: 92
  });
});

// STUN + TURN servers for WebRTC. TURN is what lets people on different
// networks (mobile data, college Wi-Fi) actually see each other.
app.get('/api/ice-servers', async (req, res) => {
  const iceServers = await getIceServers();
  res.set('Cache-Control', 'no-store');
  res.json({ iceServers, turn: hasTurn(iceServers) });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// WebRTC and Room Signaling via Socket.io
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('join-room', ({ roomId, userId, userName }) => {
    socket.join(roomId);
    if (!activeRooms[roomId]) {
      activeRooms[roomId] = new Set();
    }
    activeRooms[roomId].add(socket.id);
    
    // Associate user details with socket instance
    socket.userId = userId;
    socket.userName = userName;
    socket.roomId = roomId;

    // Notify others in room
    socket.to(roomId).emit('user-connected', {
      socketId: socket.id,
      userId,
      userName
    });

    // Send back current user list in the room
    const otherUsers = [];
    const clients = io.sockets.adapter.rooms.get(roomId);
    if (clients) {
      for (const clientSocketId of clients) {
        if (clientSocketId !== socket.id) {
          const clientSocket = io.sockets.sockets.get(clientSocketId);
          otherUsers.push({
            socketId: clientSocketId,
            userId: clientSocket?.userId,
            userName: clientSocket?.userName
          });
        }
      }
    }
    socket.emit('all-users', otherUsers);
  });

  // Relay WebRTC SDP Offers / Answers / ICE Candidates
  socket.on('sending-signal', ({ userToSignal, signal, callerId, callerName }) => {
    io.to(userToSignal).emit('user-joined', {
      signal,
      callerId,
      callerName
    });
  });

  socket.on('returning-signal', ({ signal, callerId }) => {
    io.to(callerId).emit('receiving-returned-signal', {
      signal,
      id: socket.id
    });
  });

  socket.on('ice-candidate', ({ target, candidate }) => {
    io.to(target).emit('ice-candidate', {
      sender: socket.id,
      candidate
    });
  });

  socket.on('speech-caption', ({ roomId, userName, text }) => {
    socket.to(roomId).emit('speech-caption', { userName, text });
  });

  // Collaborative Whiteboard signaling
  socket.on('draw', (drawData) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('draw', drawData);
    }
  });

  socket.on('clear-board', () => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('clear-board');
    }
  });

  // Chat message signaling
  socket.on('send-message', (msgData) => {
    if (socket.roomId) {
      io.to(socket.roomId).emit('receive-message', {
        ...msgData,
        senderId: socket.userId,
        senderName: socket.userName,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }
  });

  // Reaction events
  socket.on('send-reaction', (reaction) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('receive-reaction', {
        userName: socket.userName,
        reaction
      });
    }
  });

  // Camera / mic on-off state, so others can show an avatar or muted icon
  socket.on('media-state', ({ camOn, micOn } = {}) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('media-state', {
        socketId: socket.id,
        camOn: camOn !== false,
        micOn: micOn !== false
      });
    }
  });

  // Hand raise status
  socket.on('toggle-hand', (isRaised) => {
    if (socket.roomId) {
      io.to(socket.roomId).emit('user-hand-toggled', {
        socketId: socket.id,
        isRaised
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
    if (socket.roomId && activeRooms[socket.roomId]) {
      activeRooms[socket.roomId].delete(socket.id);
      if (activeRooms[socket.roomId].size === 0) {
        delete activeRooms[socket.roomId];
      }
      socket.to(socket.roomId).emit('user-disconnected', socket.id);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  console.log(`MeetX signaling server running on port ${PORT}`);
  const iceServers = await getIceServers();
  if (!hasTurn(iceServers)) {
    console.warn('[ICE] No TURN server configured. Calls between different networks may show no video. See backend/.env.example.');
  }
});
