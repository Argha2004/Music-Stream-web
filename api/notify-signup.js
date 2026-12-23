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
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="margin:0;padding:20px 10px;background:#090a0b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f4f6f8;-webkit-text-size-adjust:100%">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;max-width:480px;margin:0 auto;table-layout:fixed;background:#121417;border:1px solid #262a30;border-radius:18px;border-collapse:separate;overflow:hidden">
    <tr>
      <td style="padding:18px 20px;background:#0e1012;border-bottom:1px solid #1d2025">
        <span style="color:#f4f6f8;font-size:15px;font-weight:800;letter-spacing:-0.2px;vertical-align:middle">${SITE_NAME}</span>
        <span style="display:inline-block;margin-left:8px;padding:3px 9px;border-radius:999px;background:#132a21;color:#6ee7b7;border:1px solid #1f4b38;font-size:10px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;vertical-align:middle">Admin Alert</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 20px">
        <h1 style="margin:0 0 8px;color:#f4f6f8;font-size:20px;line-height:1.3;font-weight:800;letter-spacing:-0.3px;word-break:break-word">
          New Access Request
        </h1>
        <p style="margin:0 0 20px;color:#b4bcc6;font-size:14px;line-height:1.55;word-break:break-word">
          A new user has registered and is awaiting your approval to access ${SITE_NAME}.
        </p>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;table-layout:fixed;background:#181b1f;border:1px solid #262a30;border-radius:14px;border-collapse:separate">
          <tr>
            <td style="padding:14px 16px;border-bottom:1px solid #22262c">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:4px">Applicant Email</div>
              <div style="color:#f4f6f8;font-size:13px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.45;word-break:break-all;overflow-wrap:anywhere">
                <a href="mailto:${userEmail}" style="color:#f4f6f8;text-decoration:none">${userEmail}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #22262c">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:4px">Requested At</div>
              <div style="color:#d6dce3;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.45;word-break:break-word">${dateStr}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px">Status</div>
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#292110;color:#fbbf24;font-size:11px;font-weight:700">Pending Approval</span>
            </td>
          </tr>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;margin-top:20px">
          <tr>
            <td align="center" bgcolor="#34d399" style="border-radius:999px">
              <a href="${siteUrl}/admin" style="display:block;padding:13px 18px;color:#052e1e;font-size:13px;font-weight:800;text-decoration:none;text-align:center;border-radius:999px;word-break:break-word">
                Open Admin Dashboard
              </a>
            </td>
          </tr>
        </table>

        <p style="margin:18px 0 0;color:#7f8894;font-size:12px;line-height:1.5;word-break:break-word">
          Once approved, the user can immediately sign in and download the latest ${SITE_NAME} APK.
        </p>
      </td>
    </tr>
  </table>
  <p style="max-width:480px;margin:14px auto 0;padding:0 8px;color:#5c6570;font-size:11px;line-height:1.5;text-align:center;word-break:break-all">
    Sent by ${SITE_NAME} to ${DEVELOPER_EMAIL}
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
