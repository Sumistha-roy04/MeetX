const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createAuthRouter } = require('../auth');
const { createFileStore } = require('../userStore');

let server, base, mails;

async function start(opts = {}) {
  const store = createFileStore(null); // in-memory
  mails = [];
  const app = express();
  app.use(express.json());
  const { router, requireAuth } = createAuthRouter({
    getStore: async () => store,
    jwtSecret: 'test-secret',
    sendMail: async (m) => { mails.push(m); return { delivered: !!opts.delivered, errors: [] }; },
    ...opts
  });
  app.use('/api/auth', router);
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/auth`;
}
afterEach(() => server && server.close());

const post = (path, body, headers = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
    .then(async r => ({ status: r.status, body: await r.json() }));
const get = (path, headers = {}) => fetch(base + path, { headers }).then(async r => ({ status: r.status, body: await r.json() }));

test('register, login and /me with a valid token', async () => {
  await start();
  const reg = await post('/register', { name: 'Sumi', email: 'Sumi@Example.com', password: 'abc12345' });
  assert.equal(reg.status, 200);
  assert.equal(reg.body.user.email, 'sumi@example.com');
  assert.equal(reg.body.user.password, undefined, 'password hash must never be returned');

  const login = await post('/login', { email: 'sumi@example.com', password: 'abc12345' });
  assert.equal(login.status, 200);
  const me = await get('/me', { authorization: `Bearer ${login.body.token}` });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, 'Sumi');
});

test('rejects wrong password, duplicate email, weak password and bad tokens', async () => {
  await start();
  await post('/register', { name: 'A', email: 'a@example.com', password: 'abc12345' });
  assert.equal((await post('/login', { email: 'a@example.com', password: 'nope1234' })).status, 400);
  assert.match((await post('/register', { name: 'A', email: 'A@example.com', password: 'abc12345' })).body.error, /already exists/);
  assert.equal((await post('/register', { name: 'B', email: 'b@example.com', password: 'short' })).status, 400);
  assert.equal((await get('/me', { authorization: 'Bearer forged.token.here' })).status, 401);
  assert.equal((await get('/me')).status, 401);
});

test('OTP mode: direct register is refused, code expires after 5 wrong tries', async () => {
  await start({ otpEnabled: true });
  assert.equal((await post('/register', { name: 'A', email: 'a@example.com', password: 'abc12345' })).status, 403);
  const sent = await post('/send-otp', { email: 'a@example.com' });
  assert.match(sent.body.demoOtp, /^\d{6}$/);
  for (let i = 0; i < 5; i++) {
    assert.equal((await post('/register-otp', { name: 'A', email: 'a@example.com', password: 'abc12345', otp: '000000' })).status, 400);
  }
  // Even the right code no longer works after too many attempts.
  assert.equal((await post('/register-otp', { name: 'A', email: 'a@example.com', password: 'abc12345', otp: sent.body.demoOtp })).status, 400);
});

test('OTP is not returned when the email was actually delivered', async () => {
  await start({ otpEnabled: true, delivered: true });
  const sent = await post('/send-otp', { email: 'a@example.com' });
  assert.equal(sent.body.demoOtp, undefined);
  assert.equal(mails.length, 1);
});

test('Google sign-in creates the user once and links an existing email', async () => {
  const verifyGoogleToken = async (cred) => {
    if (cred !== 'good') throw new Error('bad token');
    return { sub: 'g-123', email: 'sumi@example.com', email_verified: true, name: 'Sumi R', picture: 'http://pic' };
  };
  await start({ googleClientId: 'cid', verifyGoogleToken });
  assert.equal((await get('/config')).body.googleClientId, 'cid');
  assert.equal((await post('/google', { credential: 'bad' })).status, 401);

  const first = await post('/google', { credential: 'good' });
  assert.equal(first.status, 200);
  const second = await post('/google', { credential: 'good' });
  assert.equal(second.body.user.id, first.body.user.id);
  assert.equal(first.body.user.avatarUrl, 'http://pic');
  // Google-only account cannot log in with a password.
  assert.match((await post('/login', { email: 'sumi@example.com', password: 'abc12345' })).body.error, /Google/);
});

test('Google sign-in is refused when not configured', async () => {
  await start();
  assert.equal((await post('/google', { credential: 'x' })).status, 503);
});
