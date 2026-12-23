/**
 * GET /api/verify-status?version_code=50201
 *
 * Public, uncached endpoint checked by the Android app on launch.
 * Returns whether the given version_code has been blocked by the Administrator.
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
  if (!Number.isFinite(versionCode) || versionCode <= 0) {
    return res.status(200).json({ blocked: false, versionCode: 0 })
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    const { data, error } = await supabase
      .from('blocked_versions')
      .select('version_code, version_name, reason, blocked_at')
      .eq('version_code', versionCode)
      .maybeSingle()

    if (error) throw error
    if (!data) {
      return res.status(200).json({ blocked: false, versionCode })
    }

    return res.status(200).json({
      blocked: true,
      versionCode: data.version_code,
      versionName: data.version_name || '',
      message:
        data.reason ||
        'This version was blocked by Administrator. Please update to a newer version.',
      blockedAt: data.blocked_at,
    })
  } catch (e) {
    return res.status(500).json({ error: 'check_failed', message: e.message })
  }
}
