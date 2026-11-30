// Authentication routes: email + password (optional email OTP) and Google sign-in.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { normalizeEmail, publicUser } = require('./userStore');

const OTP_TTL_MS = 10 * 60 * 1000;
const TOKEN_TTL = '7d';

const validatePassword = (password) =>
  typeof password === 'string' && password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));

function otpEmailHtml(otp) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #8b5cf6; text-align: center;">Verify Your MeetX Account</h2>
      <p>Use this one-time code to finish signing up for MeetX:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; padding: 10px 20px; background-color: #f3f4f6; border-radius: 4px; border: 1px solid #e5e7eb; color: #1e1b4b;">${otp}</span>
      </div>
      <p>This code is valid for 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>`;
}

// Verifies a Google ID token (the "credential" from the Google button) and returns its claims.
function googleVerifier(clientId) {
  const { OAuth2Client } = require('google-auth-library');
  const client = new OAuth2Client(clientId);
  return async (idToken) => {
    const ticket = await client.verifyIdToken({ idToken, audience: clientId });
    return ticket.getPayload();
  };
}

function createAuthRouter({
  getStore,
  jwtSecret,
  otpEnabled = false,
  googleClientId = '',
  verifyGoogleToken = googleClientId ? googleVerifier(googleClientId) : null,
  sendMail,
  rateLimiter = (req, res, next) => next()
}) {
  const router = express.Router();
  const otps = new Map(); // email -> { code, expiresAt, attempts }

  const issueToken = (user) => jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: TOKEN_TTL });
  const sessionResponse = (user) => ({ token: issueToken(user), user: publicUser(user) });

  const createPasswordUser = async ({ name, email, password }) => {
    const store = await getStore();
    const hashed = await bcrypt.hash(password, 10);
    return store.create({ name: String(name).trim().slice(0, 80), email, password: hashed, authProvider: 'password' });
  };

  const checkSignupInput = ({ name, email, password }) => {
    if (!name || !email || !password) return 'All fields are required';
    if (!validEmail(email)) return 'Please enter a valid email address';
    if (!validatePassword(password)) return 'Password must be at least 8 characters long and contain both letters and numbers';
    return null;
  };

  router.get('/config', (req, res) => {
    res.json({ otpEnabled, googleClientId: googleClientId || null });
  });

  router.post('/send-otp', rateLimiter, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
    const otp = crypto.randomInt(100000, 1000000).toString();
    otps.set(email, { code: otp, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });

    const result = await sendMail({
      to: email,
      subject: 'MeetX Email Verification OTP Code',
      text: `Your MeetX verification code is ${otp}. It is valid for 10 minutes.`,
      html: otpEmailHtml(otp)
    });
    if (result.delivered) return res.json({ message: 'OTP sent successfully to your email!', delivered: true });
    if (result.errors.length) console.error('[Mail] Could not send OTP email:', result.errors.join(' | '));
    return res.json({ message: 'Email is not set up on this server yet, so here is your code.', delivered: false, demoOtp: otp });
  });

  router.post('/register-otp', rateLimiter, async (req, res, next) => {
    try {
      const { name, password, otp } = req.body || {};
      const email = normalizeEmail(req.body?.email);
      const problem = checkSignupInput({ name, email, password }) || (!otp && 'All fields are required');
      if (problem) return res.status(400).json({ error: problem });
      const stored = otps.get(email);
      if (!stored || stored.expiresAt < Date.now() || stored.attempts >= 5) {
        otps.delete(email);
        return res.status(400).json({ error: 'Invalid or expired OTP code' });
      }
      if (stored.code !== String(otp).trim()) {
        stored.attempts += 1;
        return res.status(400).json({ error: 'Invalid or expired OTP code' });
      }
      otps.delete(email);
      const user = await createPasswordUser({ name, email, password });
      res.json(sessionResponse(user));
    } catch (err) { next(err); }
  });

  router.post('/register', rateLimiter, async (req, res, next) => {
    if (otpEnabled) {
      return res.status(403).json({ error: 'Email verification is required. Please sign up with the OTP code.' });
    }
    try {
      const { name, password } = req.body || {};
      const email = normalizeEmail(req.body?.email);
      const problem = checkSignupInput({ name, email, password });
      if (problem) return res.status(400).json({ error: problem });
      const user = await createPasswordUser({ name, email, password });
      res.json(sessionResponse(user));
    } catch (err) { next(err); }
  });

  router.post('/login', rateLimiter, async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body?.email);
      const password = String(req.body?.password || '');
      const user = await (await getStore()).findByEmail(email);
      // Same message for unknown email and wrong password, so emails can't be probed.
      if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
        const hint = user && !user.password ? ' This account uses Google sign-in.' : '';
        return res.status(400).json({ error: 'Invalid email or password.' + hint });
      }
      res.json(sessionResponse(user));
    } catch (err) { next(err); }
  });

  router.post('/google', rateLimiter, async (req, res, next) => {
    if (!verifyGoogleToken) return res.status(503).json({ error: 'Google sign-in is not configured on the server' });
    let claims;
    try {
      claims = await verifyGoogleToken(String(req.body?.credential || ''));
    } catch (err) {
      return res.status(401).json({ error: 'Google sign-in failed. Please try again.' });
    }
    try {
      if (!claims?.email || claims.email_verified === false) {
        return res.status(401).json({ error: 'Your Google email is not verified' });
      }
      const store = await getStore();
      let user = await store.findByEmail(claims.email);
      if (user) {
        // Link Google to an existing account with the same verified email.
        if (!user.googleId) user = await store.update(user.id, { googleId: claims.sub, avatarUrl: user.avatarUrl || claims.picture || '' });
      } else {
        user = await store.create({
          name: claims.name || claims.email.split('@')[0],
          email: claims.email,
          googleId: claims.sub,
          avatarUrl: claims.picture || '',
          authProvider: 'google'
        });
      }
      res.json(sessionResponse(user));
    } catch (err) { next(err); }
  });

  // Middleware: require a valid "Authorization: Bearer <token>" header.
  const requireAuth = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Not signed in' });
    try {
      const { userId } = jwt.verify(token, jwtSecret);
      const user = await (await getStore()).findById(userId);
      if (!user) return res.status(401).json({ error: 'Account not found' });
      req.user = user;
      next();
    } catch {
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
  };

  router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

  // Duplicate email and unexpected errors.
  router.use((err, req, res, next) => {
    if (err.code === 'DUPLICATE') return res.status(400).json({ error: 'An account with this email already exists' });
    console.error('[Auth] Unexpected error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return { router, requireAuth };
}

module.exports = { createAuthRouter, validatePassword };
