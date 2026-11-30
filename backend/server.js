const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { getIceServers, hasTurn } = require('./iceServers');

const app = express();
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
    const transporterConfig = isGmail ? {
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: cleanPass
      }
    } : {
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

// Local file persistence database for users
const USERS_FILE = path.join(__dirname, 'users.json');

const loadUsers = () => {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('[DB] Failed to load users, returning default', err);
  }
  return [
    {
      id: 'u1',
      name: 'Jane Doe',
      email: 'jane@meetx.com',
      password: '',
      company: 'MeetX Corp',
      timezone: 'GMT+5:30',
      theme: 'dark'
    }
  ];
};

const saveUsers = (usersList) => {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(usersList, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB] Failed to save users', err);
  }
};

const users = loadUsers();

// Setup default user password hash 'password123' if not set
if (users[0] && !users[0].password) {
  bcrypt.hash('password123', 10).then(hash => {
    users[0].password = hash;
    saveUsers(users);
  });
}

const meetings = [];
const activeRooms = {}; // roomId -> Set of socketIds
const otps = {}; // email -> otp store

// Authentication endpoints
app.post('/api/auth/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
  otps[email] = otp;
  console.log(`[OTP Verification] Generated OTP for ${email}: ${otp}`);

  const mailOptions = {
    from: process.env.SMTP_USER || '"MeetX Team" <noreply@meetx.com>',
    to: email,
    subject: 'MeetX Email Verification OTP Code',
    text: `Your verification OTP code for MeetX is: ${otp}. This code is valid for 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #8b5cf6; text-align: center;">Verify Your MeetX Account</h2>
        <p>Thank you for signing up for MeetX. Please use the following One-Time Password (OTP) to complete your registration:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; padding: 10px 20px; background-color: #f3f4f6; border-radius: 4px; border: 1px solid #e5e7eb; color: #1e1b4b;">${otp}</span>
        </div>
        <p>This code is valid for 10 minutes. If you did not request this verification, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 35px 0 20px;" />
        <p style="font-size: 11px; color: #9ca3af; text-align: center;">&copy; 2026 MeetX Inc. All rights reserved.</p>
      </div>
    `
  };

  try {
    // 1. HTTP-based Email APIs (Works perfectly on Render free tier since standard SMTP ports are blocked)
    if (process.env.RESEND_API_KEY) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'MeetX Team <onboarding@resend.dev>',
          to: email,
          subject: 'MeetX Email Verification OTP Code',
          html: mailOptions.html
        })
      });
      const resData = await response.json();
      if (response.ok) {
        console.log(`[Mail API] OTP sent successfully via Resend API to ${email}`);
        return res.json({ message: 'OTP sent successfully to your email!', otp });
      } else {
        console.error('[Mail API] Resend API error:', resData);
      }
    } else if (process.env.BREVO_API_KEY) {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: 'MeetX Team', email: process.env.SMTP_USER || 'sumistharoy45@gmail.com' },
          to: [{ email: email }],
          subject: 'MeetX Email Verification OTP Code',
          htmlContent: mailOptions.html
        })
      });
      const resData = await response.json();
      if (response.ok) {
        console.log(`[Mail API] OTP sent successfully via Brevo API to ${email}`);
        return res.json({ message: 'OTP sent successfully to your email!', otp });
      } else {
        console.error('[Mail API] Brevo API error:', resData);
      }
    }

    // 2. SMTP Transport fallback
    if (mailTransporter) {
      const info = await mailTransporter.sendMail(mailOptions);
      console.log(`[Mail Server] OTP email sent successfully to ${email}`);
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`[Mail Server] Ethereal Preview URL: ${previewUrl}`);
      }
      res.json({ message: 'OTP sent successfully to your email!', previewUrl, otp });
    } else {
      res.json({ message: 'OTP generated (Mail server offline)', otp });
    }
  } catch (err) {
    console.error(`[Mail Server] Error sending email to ${email}`, err);
    res.json({ message: 'OTP generated (SMTP/API send failure)', error: err.message, otp });
  }
});

const validatePassword = (password) => {
  if (password.length < 8) return false;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasLetter && hasNumber;
};

app.post('/api/auth/register-otp', async (req, res) => {
  try {
    const { name, email, password, otp } = req.body;
    if (!name || !email || !password || !otp) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long and contain both letters and numbers' });
    }
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User already exists' });
    }
    if (otps[email] !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP code' });
    }

    // Success - delete OTP
    delete otps[email];

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: 'u_' + Math.random().toString(36).substr(2, 9),
      name,
      email,
      password: hashedPassword,
      company: '',
      timezone: 'GMT+5:30',
      theme: 'dark'
    };
    users.push(newUser);
    saveUsers(users);
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET);
    res.json({ token, user: { id: newUser.id, name, email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long and contain both letters and numbers' });
    }
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: 'u_' + Math.random().toString(36).substr(2, 9),
      name,
      email,
      password: hashedPassword,
      company: '',
      timezone: 'GMT+5:30',
      theme: 'dark'
    };
    users.push(newUser);
    saveUsers(users);
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET);
    res.json({ token, user: { id: newUser.id, name, email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, company: user.company, theme: user.theme } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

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
