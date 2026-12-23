/**
 * POST /api/notify-password-changed
 * Body: { email: string }
 *
 * Sends a security email notification to the user whenever their account
 * password is changed or reset successfully.
 *
 * Mail provider is configured via environment variables:
 *   - RESEND_API_KEY
 *   - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const SITE_NAME = 'Zuno'
const DEVELOPER_EMAIL = (process.env.DEVELOPER_EMAIL || 'arghadeeppakhira@gmail.com').toLowerCase()

function buildPasswordChangedEmail({ userEmail, changedAt, siteUrl }) {
  const subject = `[${SITE_NAME}] Security Notice: Your password has been changed`
  const dateStr = changedAt ? new Date(changedAt).toUTCString() : new Date().toUTCString()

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
        <span style="display:inline-block;margin-left:8px;padding:3px 9px;border-radius:999px;background:#132a21;color:#6ee7b7;border:1px solid #1f4b38;font-size:10px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;vertical-align:middle">Security</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 20px">
        <h1 style="margin:0 0 8px;color:#f4f6f8;font-size:20px;line-height:1.3;font-weight:800;letter-spacing:-0.3px;word-break:break-word">
          Password Changed
        </h1>
        <p style="margin:0 0 20px;color:#b4bcc6;font-size:14px;line-height:1.55;word-break:break-word">
          The password for your ${SITE_NAME} account was updated successfully.
        </p>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;table-layout:fixed;background:#181b1f;border:1px solid #262a30;border-radius:14px;border-collapse:separate">
          <tr>
            <td style="padding:14px 16px;border-bottom:1px solid #22262c">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:4px">Account</div>
              <div style="color:#f4f6f8;font-size:13px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.45;word-break:break-all;overflow-wrap:anywhere">
                <a href="mailto:${userEmail}" style="color:#f4f6f8;text-decoration:none">${userEmail}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #22262c">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:4px">Time</div>
              <div style="color:#d6dce3;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.45;word-break:break-word">${dateStr}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px">
              <div style="color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px">Status</div>
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#132a21;color:#34d399;font-size:11px;font-weight:700">Updated &amp; Active</span>
            </td>
          </tr>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;margin-top:20px">
          <tr>
            <td align="center" bgcolor="#34d399" style="border-radius:999px">
              <a href="${siteUrl}/login" style="display:block;padding:13px 18px;color:#052e1e;font-size:13px;font-weight:800;text-decoration:none;text-align:center;border-radius:999px;word-break:break-word">
                Sign in to ${SITE_NAME}
              </a>
            </td>
          </tr>
        </table>

        <div style="margin-top:20px;padding:14px 16px;background:#2d161b;border:1px solid #57222d;border-radius:12px">
          <div style="margin:0 0 4px;color:#fda4af;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px">
            Didn&apos;t make this change?
          </div>
          <div style="margin:0;color:#e5d2d6;font-size:12px;line-height:1.55;word-break:break-word">
            Contact support immediately at
            <a href="mailto:${DEVELOPER_EMAIL}" style="color:#ffffff;text-decoration:underline;word-break:break-all">${DEVELOPER_EMAIL}</a>
            or <a href="${siteUrl}/report" style="color:#ffffff;text-decoration:underline">submit a security report</a>.
          </div>
        </div>
      </td>
    </tr>
  </table>
  <p style="max-width:480px;margin:14px auto 0;padding:0 8px;color:#5c6570;font-size:11px;line-height:1.5;text-align:center;word-break:break-word">
    Automated security alert from ${SITE_NAME}.
  </p>
</body>
</html>`

  const text = `[${SITE_NAME}] Security Notice: Password Changed\n\nThe password for your ${SITE_NAME} account (${userEmail}) was changed successfully on ${dateStr}.\n\nIf you made this change, you can sign in with your new password at: ${siteUrl}/login\n\nIf you did NOT make this change, please contact ${DEVELOPER_EMAIL} or report an issue immediately at: ${siteUrl}/report\n`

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
      from: process.env.MAIL_FROM || `${SITE_NAME} Security <onboarding@resend.dev>`,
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
    from: process.env.MAIL_FROM || `${SITE_NAME} Security <${process.env.SMTP_USER}>`,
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
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: 'server_not_configured' })
  }

  // Determine user email either from verified Bearer token or from request body
  let userEmail = req.body?.email?.trim()

  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (token) {
    try {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      const { data: auth } = await supabase.auth.getUser(token)
      if (auth?.user?.email) {
        userEmail = auth.user.email
      }
    } catch {
      // Continue with body email if provided
    }
  }

  if (!userEmail) {
    return res.status(400).json({ error: 'email_required' })
  }

  const siteUrl = `https://${req.headers.host}`
  const { subject, html, text } = buildPasswordChangedEmail({
    userEmail,
    changedAt: req.body?.changedAt || new Date().toISOString(),
    siteUrl,
  })

  try {
    let provider
    if (process.env.RESEND_API_KEY) {
      provider = await sendViaResend({ to: userEmail, subject, html, text })
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      provider = await sendViaSmtp({ to: userEmail, subject, html, text })
    } else {
      return res.status(200).json({ sent: false, reason: 'no_email_provider_configured' })
    }
    return res.status(200).json({ sent: true, provider })
  } catch (e) {
    return res.status(502).json({ sent: false, error: 'send_failed', message: e.message })
  }
}

