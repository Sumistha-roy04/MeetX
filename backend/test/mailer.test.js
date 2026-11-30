const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sendMail } = require('../mailer');

const msg = { to: 'a@example.com', subject: 's', html: '<p>h</p>', text: 't' };
const ok = async () => ({ ok: true, text: async () => '' });

test('reports not delivered when no provider is configured', async () => {
  const r = await sendMail({ ...msg, env: {}, fetchImpl: ok });
  assert.equal(r.delivered, false);
  assert.deepEqual(r.errors, []);
});

test('sends through Brevo with the configured sender', async () => {
  let body;
  const fetchImpl = async (url, opts) => { assert.match(url, /brevo/); body = JSON.parse(opts.body); return ok(); };
  const r = await sendMail({ ...msg, env: { BREVO_API_KEY: 'k', BREVO_SENDER: 'me@example.com' }, fetchImpl });
  assert.deepEqual([r.delivered, r.provider], [true, 'brevo']);
  assert.equal(body.sender.email, 'me@example.com');
  assert.equal(body.to[0].email, 'a@example.com');
});

test('falls back to the next provider when one fails', async () => {
  const fetchImpl = async (url) => (/brevo/.test(url) ? { ok: false, status: 401, text: async () => 'bad key' } : ok());
  const r = await sendMail({ ...msg, env: { BREVO_API_KEY: 'k', BREVO_SENDER: 'x@y.z', RESEND_API_KEY: 'r' }, fetchImpl });
  assert.equal(r.provider, 'resend');
  assert.match(r.errors[0], /brevo: .*401/);
});

test('a hanging SMTP server times out instead of blocking forever', async () => {
  const transporter = { sendMail: () => new Promise(() => {}) }; // never resolves, like blocked SMTP on Render
  const started = Date.now();
  const r = await sendMail({ ...msg, env: { SMTP_USER: 'u', SMTP_PASS: 'p' }, transporter, timeoutMs: 50 });
  assert.equal(r.delivered, false);
  assert.match(r.errors[0], /smtp: SMTP timed out/);
  assert.ok(Date.now() - started < 1000);
});
