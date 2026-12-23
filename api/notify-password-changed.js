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
                Security
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:30px 28px 32px">
        <h1 style="margin:0 0 8px;color:#f4f6f8;font-size:22px;font-weight:800;letter-spacing:-0.4px">
          Password Changed
        </h1>
        <p style="margin:0 0 22px;color:#b4bcc6;font-size:14px;line-height:1.6">
          The password for your ${SITE_NAME} account was updated successfully.
        </p>

        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#181b1f;border:1px solid #262a30;border-radius:14px">
          <tr>
            <td style="padding:16px 18px;border-bottom:1px solid #22262c">
              <p style="margin:0 0 4px;color:#7f8894;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px">Account</p>
              <p style="margin:0;color:#f4f6f8;font-size:15px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all">
                <a href="mailto:${userEmail}" style="color:#f4f6f8 !important;text-decoration:none !important;pointer-events:none">${userEmail}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 18px">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%">
                <tr>
                  <td style="padding:4px 0;color:#7f8894;font-size:12px">Time</td>
                  <td style="padding:4px 0;color:#d6dce3;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;text-align:right">${dateStr}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#7f8894;font-size:12px">Status</td>
                  <td style="padding:4px 0;text-align:right">
                    <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#132a21;color:#34d399;font-size:11px;font-weight:700">Updated &amp; Active</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <div style="margin-top:24px">
          <a href="${siteUrl}/login" style="display:inline-block;background:#34d399;color:#052e1e;font-weight:800;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:13px">
            Sign in to ${SITE_NAME} &rarr;
          </a>
        </div>

        <div style="margin-top:24px;padding:14px 16px;background:#2d161b;border:1px solid #57222d;border-radius:12px">
          <p style="margin:0 0 4px;color:#fda4af;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px">
            Didn&apos;t make this change?
          </p>
          <p style="margin:0;color:#e5d2d6;font-size:12px;line-height:1.55">
            Contact support immediately at
            <a href="mailto:${DEVELOPER_EMAIL}" style="color:#ffffff;text-decoration:underline">${DEVELOPER_EMAIL}</a>
            or <a href="${siteUrl}/report" style="color:#ffffff;text-decoration:underline">submit a security report</a>.
          </p>
        </div>
      </td>
    </tr>
  </table>
  <p style="max-width:520px;margin:18px auto 0;color:#5c6570;font-size:11px;text-align:center">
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

