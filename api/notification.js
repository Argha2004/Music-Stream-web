/**
 * GET /api/notification
 *
 * Public, uncached endpoint polled by the Android app on launch. Returns the
 * newest announcement created by the Admin from /admin → Notify.
 *
 * Returns { id: null } when no notification has been published yet.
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

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    const { data, error } = await supabase
      .from('app_notifications')
      .select('id, title, message, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    if (!data) {
      return res.status(200).json({ id: null })
    }

    return res.status(200).json({
      id: data.id,
      title: data.title || 'Announcement',
      message: data.message || '',
      createdAt: data.created_at,
    })
  } catch (e) {
    return res.status(500).json({ error: 'fetch_failed', message: e.message })
  }
}
