// Sends the sign-up OTP email.
//
// Render's free plan blocks outgoing SMTP ports (25, 465, 587), so Gmail SMTP
// just hangs there. Use an HTTP email API instead:
//   BREVO_API_KEY  (free 300 emails/day, sender = a verified email, set BREVO_SENDER or SMTP_USER)
//   RESEND_API_KEY (free, but without your own domain it only delivers to your own Resend email)
// SMTP (SMTP_USER/SMTP_PASS) still works locally or on hosts that allow it.
// Every attempt has a timeout so the sign-up page never spins forever.

const DEFAULT_TIMEOUT_MS = 10000;

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function sendViaBrevo({ to, subject, html, env, fetchImpl, timeoutMs }) {
  const sender = env.BREVO_SENDER || env.SMTP_USER;
  if (!sender) throw new Error('Brevo needs BREVO_SENDER (a verified sender email)');
  const res = await withTimeout(fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { accept: 'application/json', 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { name: 'MeetX Team', email: sender }, to: [{ email: to }], subject, htmlContent: html })
  }), timeoutMs, 'Brevo');
  if (!res.ok) throw new Error(`Brevo responded ${res.status}: ${await res.text().catch(() => '')}`);
}

async function sendViaResend({ to, subject, html, env, fetchImpl, timeoutMs }) {
  const res = await withTimeout(fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.RESEND_FROM || 'MeetX Team <onboarding@resend.dev>', to, subject, html })
  }), timeoutMs, 'Resend');
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${await res.text().catch(() => '')}`);
}

/**
 * Try each configured provider in turn. Returns { delivered, provider, errors }.
 * delivered is true only when a real inbox should receive the email.
 */
async function sendMail({ to, subject, html, text, env = process.env, fetchImpl = globalThis.fetch, transporter = null, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const errors = [];
  const attempts = [];
  if (env.BREVO_API_KEY) attempts.push(['brevo', () => sendViaBrevo({ to, subject, html, env, fetchImpl, timeoutMs })]);
  if (env.RESEND_API_KEY) attempts.push(['resend', () => sendViaResend({ to, subject, html, env, fetchImpl, timeoutMs })]);
  if (transporter && env.SMTP_USER && env.SMTP_PASS) {
    attempts.push(['smtp', () => withTimeout(transporter.sendMail({ from: env.SMTP_USER, to, subject, text, html }), timeoutMs, 'SMTP')]);
  }

  for (const [provider, attempt] of attempts) {
    try {
      await attempt();
      return { delivered: true, provider, errors };
    } catch (err) {
      errors.push(`${provider}: ${err.message}`);
    }
  }
  return { delivered: false, provider: null, errors };
}

module.exports = { sendMail, withTimeout };
