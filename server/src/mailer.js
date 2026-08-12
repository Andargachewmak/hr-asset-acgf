const nodemailer = require('nodemailer')

let cachedTransporter // undefined = not resolved yet, null = no SMTP configured

function getTransporter() {
  if (cachedTransporter !== undefined) return cachedTransporter
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    cachedTransporter = null
    return cachedTransporter
  }
  const port = Number(SMTP_PORT) || 587
  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  return cachedTransporter
}

// Sends an email. If SMTP isn't configured (e.g. local dev with no env vars set),
// logs the message to the console instead of failing, so flows that depend on
// email (like password reset) still work end-to-end during development.
async function sendMail({ to, subject, html, text }) {
  const transporter = getTransporter()
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'ACGF HR <no-reply@acgf.local>'
  if (!transporter) {
    console.warn('[mailer] SMTP not configured — logging email instead of sending it.')
    console.warn(`[mailer] To: ${to}\n[mailer] Subject: ${subject}\n[mailer] ${text || html}`)
    return { delivered: false }
  }
  await transporter.sendMail({ from, to, subject, html, text })
  return { delivered: true }
}

module.exports = { sendMail }
