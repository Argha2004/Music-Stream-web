/**
 * POST /api/notify-decision
 * Body: { email: string, status: 'approved' | 'rejected' }
 *
 * Emails a user that their access request was approved or rejected.
 *
 * Security: the caller must present the developer's Supabase access token.
 * Without this anyone could use the endpoint to send mail from your domain.
 *
 * Provider is chosen by environment variables, so you can switch without
 * touching code:
 *   RESEND_API_KEY            → Resend  (needs a VERIFIED DOMAIN to email
 *                               anyone other than your own account)
 *   SMTP_HOST/USER/PASS       → any SMTP service (Gmail, Brevo, SendGrid…),
 *                               which only needs a verified SENDER ADDRESS
 * If neither is set the call succeeds but reports that email was skipped —
 * the approval itself already happened in the database.
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const DEVELOPER_EMAIL = (process.env.DEVELOPER_EMAIL || 'arghadeeppakhira@gmail.com').toLowerCase()
const SITE_NAME = 'Zuno'

function buildEmail({ status, siteUrl }) {
  const approved = status === 'approved'
  const subject = approved
    ? `Your ${SITE_NAME} access has been approved`
    : `Your ${SITE_NAME} account approval status was rejected`

  const heading = approved ? 'Access approved' : 'Account approval rejected'
  const body = approved
    ? `Your request to access ${SITE_NAME} has been approved. You can now sign in and download the app.`
    : `Your account approval status for ${SITE_NAME} was rejected by the administrator. Your account has been removed. You can sign up again and submit a new approval request to the admin.`

  const badgeBg = approved ? '#132a21' : '#2d161b'
  const badgeColor = approved ? '#6ee7b7' : '#fda4af'
  const badgeBorder = approved ? '#1f4b38' : '#57222d'
  const badgeText = approved ? 'Approved' : 'Rejected'
  const btnBg = approved ? '#34d399' : '#e11d48'
  const btnText = approved ? '#052e1e' : '#ffffff'
  const btnHref = approved ? `${siteUrl}/login` : `${siteUrl}/signup`
  const btnLabel = approved ? `Sign in to ${SITE_NAME}` : 'Request access again'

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
        <span style="display:inline-block;margin-left:8px;padding:3px 9px;border-radius:999px;background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};font-size:10px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;vertical-align:middle">${badgeText}</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 20px">
        <h1 style="margin:0 0 8px;color:#f4f6f8;font-size:20px;line-height:1.3;font-weight:800;letter-spacing:-0.3px;word-break:break-word">${heading}</h1>
        <p style="margin:0 0 22px;color:#b4bcc6;font-size:14px;line-height:1.6;word-break:break-word">${body}</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%">
          <tr>
            <td align="center" bgcolor="${btnBg}" style="border-radius:999px">
              <a href="${btnHref}" style="display:block;padding:13px 18px;color:${btnText};font-size:13px;font-weight:800;text-decoration:none;text-align:center;border-radius:999px;word-break:break-word">${btnLabel}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  <p style="max-width:480px;margin:14px auto 0;padding:0 8px;color:#5c6570;font-size:11px;line-height:1.5;text-align:center;word-break:break-word">
    You received this because you requested access to ${SITE_NAME}.
  </p>
</body>
</html>`

  const text = `${heading}\n\n${body}\n\n${approved ? `${siteUrl}/login` : `${siteUrl}/signup`}`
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
  // Imported lazily so deployments without SMTP configured don't pay for it.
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
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: 'server_not_configured' })
  }

  // ---- authorise: must be the developer ----
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'missing_token' })

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  const { data: auth, error: authError } = await supabase.auth.getUser(token)
  if (authError || !auth?.user) return res.status(401).json({ error: 'invalid_token' })
  if ((auth.user.email || '').toLowerCase() !== DEVELOPER_EMAIL) {
    return res.status(403).json({ error: 'not_admin' })
  }

  // ---- validate ----
  const { email, status, userId } = req.body || {}
  if (!email || !['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'bad_request' })
  }

  // If rejected, attempt to delete user from database as well
  if (status === 'rejected' && userId) {
    try {
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (serviceKey) {
        const adminClient = createClient(SUPABASE_URL, serviceKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
        await adminClient.auth.admin.deleteUser(userId)
      } else {
        const authedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
        await authedClient.rpc('delete_user_account', { target_user_id: userId })
      }
    } catch (delErr) {
      console.warn('Backend account deletion attempt:', delErr?.message)
    }
  }

  const siteUrl = `https://${req.headers.host}`
  const { subject, html, text } = buildEmail({ status, siteUrl })

  try {
    let provider
    if (process.env.RESEND_API_KEY) {
      provider = await sendViaResend({ to: email, subject, html, text })
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      provider = await sendViaSmtp({ to: email, subject, html, text })
    } else {
      // Not an error: the decision is already saved, email is a nicety.
      return res.status(200).json({ sent: false, reason: 'no_email_provider_configured' })
    }
    return res.status(200).json({ sent: true, provider })
  } catch (e) {
    // Report the failure without implying the approval failed.
    return res.status(502).json({ sent: false, error: 'send_failed', message: e.message })
  }
}
