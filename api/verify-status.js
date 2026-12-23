/**
 * GET /api/verify-status?version_code=50201&email=...&device_id=...
 *
 * Public, uncached endpoint checked by the Android app.
 * Returns whether the given version_code OR individual user/device has been
 * blocked by the Administrator.
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Access-Control-Allow-Origin', '*')

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'method_not_allowed' })
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: 'server_not_configured' })
  }

  const versionCode = Number(req.query.version_code || 0)
  const email = String(req.query.email || '').trim().toLowerCase()
  const deviceId = String(req.query.device_id || '').trim()

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

    // 1. Check if this individual user (by email or device_id) is blocked
    if (email) {
      const { data: userBlock } = await supabase
        .from('blocked_users')
        .select('user_email, reason, blocked_at')
        .eq('user_email', email)
        .maybeSingle()

      if (userBlock) {
        return res.status(200).json({
          blocked: true,
          scope: 'user',
          versionCode: Number.isFinite(versionCode) ? versionCode : 0,
          message:
            userBlock.reason ||
            'Your account was blocked by Administrator. Please contact support.',
          blockedAt: userBlock.blocked_at,
        })
      }
    }

    if (deviceId) {
      const { data: devBlock } = await supabase
        .from('blocked_users')
        .select('user_email, reason, blocked_at')
        .eq('device_id', deviceId)
        .maybeSingle()

      if (devBlock) {
        return res.status(200).json({
          blocked: true,
          scope: 'user',
          versionCode: Number.isFinite(versionCode) ? versionCode : 0,
          message:
            devBlock.reason ||
            'Your device was blocked by Administrator. Please contact support.',
          blockedAt: devBlock.blocked_at,
        })
      }
    }

    // 2. Check if this app version is blocked for all users
    if (Number.isFinite(versionCode) && versionCode > 0) {
      const { data, error } = await supabase
        .from('blocked_versions')
        .select('version_code, version_name, reason, blocked_at')
        .eq('version_code', versionCode)
        .maybeSingle()

      if (error) throw error
      if (data) {
        return res.status(200).json({
          blocked: true,
          scope: 'version',
          versionCode: data.version_code,
          versionName: data.version_name || '',
          message:
            data.reason ||
            'This version was blocked by Administrator. Please update to a newer version.',
          blockedAt: data.blocked_at,
        })
      }
    }

    return res.status(200).json({ blocked: false, versionCode: Number.isFinite(versionCode) ? versionCode : 0 })
  } catch (e) {
    return res.status(500).json({ error: 'check_failed', message: e.message })
  }
}
