/**
 * POST /api/notify-signup
 * Body: { email: string } OR Supabase Webhook payload { record: { email: string } }
 *
 * Sends an email notification to the Admin/Developer (DEVELOPER_EMAIL)
 * whenever a new user signs up and submits an access request.
 *
 * Mail provider is configured via environment variables:
 *   - RESEND_API_KEY
 *   - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const DEVELOPER_EMAIL = (process.env.DEVELOPER_EMAIL || 'arghadeeppakhira@gmail.com').toLowerCase()
const SITE_NAME = 'Zuno'

function buildAdminSignupEmail({ userEmail, requestedAt, siteUrl }) {
  const subject = `[${SITE_NAME}] New Access Request: ${userEmail}`
  const dateStr = requestedAt
    ? new Date(requestedAt).toUTCString()
    : new Date().toUTCString()

  const html = `<!doctype html>
<html>
<head><meta name="color-scheme" content="dark"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:36px 16px;background:#090a0b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f4f6f8">
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px;margin:0 auto;background:#121417;border:1px solid #262a30;border-radius:20px;overflow:hidden">
    <tr>
      <td style="padding:22px 28px;border-bottom:1px solid #1d2025;background:#0e1012">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%">
          <tr>
            <td style="vertical-align:middle">
              <span style="color:#f4f6f8;font-size:16px;font-weight:800;letter-spacing:-0.3px">${SITE_NAME}</span>
            </td>
            <td style="text-align:right;vertical-align:middle">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#132a21;color:#6ee7b7;border:1px solid #1f4b38;font-size:10px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase">
                Admin Alert
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:30px 28px 32px">
        <h1 style="margin:0 0 8px;color:#f4f6f8;font-size:22px;font-weight:800;letter-spacing:-0.4px">
          New Access Request
        </h1>
        <p style="margin:0 0 22px;color:#b4bcc6;font-size:14px;line-height:1.6">
          A new user has registered and is awaiting your approval to access ${SITE_NAME}.
        </p>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#181b1f;border:1px solid #262a30;border-radius:14px">
          <tr>
            <td style="padding:16px 18px;border-bottom:1px solid #22262c">
              <p style="margin:0 0 4px;color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px">Applicant Email</p>
              <p style="margin:0;color:#f4f6f8;font-size:15px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all;text-decoration:none">
                <a href="mailto:${userEmail}" style="color:#f4f6f8 !important;text-decoration:none !important;pointer-events:none">${userEmail}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 18px">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%">
                <tr>
                  <td style="padding:4px 0;color:#7f8894;font-size:12px">Requested</td>
                  <td style="padding:4px 0;color:#d6dce3;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;text-align:right">${dateStr}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#7f8894;font-size:12px">Status</td>
                  <td style="padding:4px 0;text-align:right">
                    <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#292110;color:#fbbf24;font-size:11px;font-weight:700">Pending Approval</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <div style="margin-top:24px">
          <a href="${siteUrl}/admin" style="display:inline-block;background:#34d399;color:#052e1e;font-weight:800;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:13px">
            Open Admin Dashboard &rarr;
          </a>
        </div>

        <p style="margin:20px 0 0;color:#7f8894;font-size:12px;line-height:1.5">
          Once approved, the user can immediately sign in and download the latest ${SITE_NAME} APK.
        </p>
      </td>
    </tr>
  </table>
  <p style="max-width:520px;margin:18px auto 0;color:#5c6570;font-size:11px;text-align:center">
    Sent by ${SITE_NAME} to Administrator (${DEVELOPER_EMAIL})
  </p>
</body>
</html>`

  const text = `[${SITE_NAME}] New Access Request\n\nA new user has registered an account and is awaiting your approval.\n\n- Email: ${userEmail}\n- Requested: ${dateStr}\n- Status: Pending Approval\n\nOpen Admin Dashboard to review & approve:\n${siteUrl}/admin\n`

  return { subject, html, text }
}

async function sendViaResend({ to, subject, html, text }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || `${SITE_NAME} <onboarding@resend.dev>`,
      to: [to],
      subject,
      html,
      text,
    }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
  return 'resend'
}

async function sendViaSmtp({ to, subject, html, text }) {
  const nodemailer = (await import('nodemailer')).default
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
  await transport.sendMail({
    from: process.env.MAIL_FROM || `${SITE_NAME} <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    text,
  })
  return 'smtp'
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' })

  // Support both direct client call { email } and Supabase Webhook payload { record: { email } }
  const rawEmail = req.body?.email || req.body?.record?.email || ''
  const requestedAt = req.body?.requested_at || req.body?.record?.requested_at || new Date().toISOString()
  const userEmail = (typeof rawEmail === 'string' ? rawEmail.trim() : '').toLowerCase()

  if (!userEmail || !userEmail.includes('@')) {
    return res.status(400).json({ error: 'invalid_email' })
  }

  // Developer signing up doesn't need to notify themselves
  if (userEmail === DEVELOPER_EMAIL) {
    return res.status(200).json({ sent: false, reason: 'developer_signup' })
  }

  const siteUrl = `https://${req.headers.host}`
  const { subject, html, text } = buildAdminSignupEmail({ userEmail, requestedAt, siteUrl })

  try {
    let provider
    if (process.env.RESEND_API_KEY) {
      provider = await sendViaResend({ to: DEVELOPER_EMAIL, subject, html, text })
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      provider = await sendViaSmtp({ to: DEVELOPER_EMAIL, subject, html, text })
    } else {
      return res.status(200).json({ sent: false, reason: 'no_email_provider_configured' })
    }
    return res.status(200).json({ sent: true, provider, to: DEVELOPER_EMAIL })
  } catch (e) {
    console.error('Failed to send admin signup notification:', e)
    return res.status(502).json({ sent: false, error: 'send_failed', message: e.message })
  }
}
