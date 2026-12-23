import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  KeyRound,
  RefreshCw,
  Search,
  Ban,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Users,
  Layers,
  X,
} from 'lucide-react'
import {
  fetchDeviceVerifications,
  deleteDeviceVerification,
  fetchBlockedVersions,
  blockAppVersion,
  unblockAppVersion,
  fetchBlockedUsers,
  blockUser,
  unblockUser,
} from '../lib/supabase'
import Sheet from '../components/Sheet'
import Reveal from '../components/Reveal'
import SectionLabel from '../components/SectionLabel'

function getInitials(name, email) {
  const source = (name || email || '?').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return source.slice(0, 2).toUpperCase()
}

export default function AdminVerifications() {
  const [records, setRecords] = useState([])
  const [blockedVersions, setBlockedVersions] = useState([])
  const [blockedUsers, setBlockedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const [blockCode, setBlockCode] = useState('')
  const [blockName, setBlockName] = useState('')
  const [blockReason, setBlockReason] = useState(
    'This version was blocked by Administrator. Please update to a newer version.',
  )
  const [blocking, setBlocking] = useState(false)

  const loadAll = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [recs, blocked, bUsers] = await Promise.all([
        fetchDeviceVerifications(),
        fetchBlockedVersions(),
        fetchBlockedUsers().catch(() => []),
      ])
      setRecords(recs)
      setBlockedVersions(blocked)
      setBlockedUsers(bUsers)
    } catch (e) {
      setError(
        e.message?.includes('does not exist')
          ? "Tables not yet created in Supabase. Run 'supabase/device-verifications.sql' in Supabase SQL Editor."
          : e.message,
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const blockedSet = useMemo(
    () => new Set(blockedVersions.map((b) => Number(b.version_code))),
    [blockedVersions],
  )

  const blockedUsersSet = useMemo(
    () => new Set(blockedUsers.map((u) => (u.user_email || '').toLowerCase())),
    [blockedUsers],
  )

  const uniqueUsers = useMemo(
    () => new Set(records.map((r) => r.user_email?.toLowerCase()).filter(Boolean)).size,
    [records],
  )

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return records
    return records.filter((r) =>
      [
        r.user_name,
        r.user_email,
        r.device_id,
        r.passkey_code,
        r.version_name,
        String(r.version_code),
        r.device_model,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    )
  }, [records, search])

  async function handleBlock(versionCode, versionName, reason) {
    const codeNum = Number(versionCode)
    if (!Number.isFinite(codeNum) || codeNum <= 0) {
      setError('Please enter a valid numeric version code (e.g. 50201).')
      return
    }
    setBlocking(true)
    setError(null)
    setNotice(null)
    try {
      const saved = await blockAppVersion({ versionCode: codeNum, versionName, reason })
      setBlockedVersions((prev) => {
        const without = prev.filter((b) => Number(b.version_code) !== codeNum)
        return [saved, ...without].sort((a, b) => Number(b.version_code) - Number(a.version_code))
      })
      setBlockCode('')
      setBlockName('')
      setNotice(
        `Version ${versionName ? `v${versionName} ` : ''}(${codeNum}) is now blocked for all users.`,
      )
    } catch (e) {
      setError(`Failed to block version: ${e.message}`)
    } finally {
      setBlocking(false)
    }
  }

  async function handleUnblock(versionCode) {
    setError(null)
    setNotice(null)
    try {
      await unblockAppVersion(versionCode)
      setBlockedVersions((prev) => prev.filter((b) => Number(b.version_code) !== Number(versionCode)))
      setNotice(`Version code ${versionCode} unblocked.`)
    } catch (e) {
      setError(`Failed to unblock version: ${e.message}`)
    }
  }

  async function handleBlockUser(record) {
    setError(null)
    setNotice(null)
    try {
      const saved = await blockUser({
        email: record.user_email,
        userName: record.user_name,
        deviceId: record.device_id,
        reason: 'Your account was blocked by Administrator. Please contact support.',
      })
      setBlockedUsers((prev) => [saved, ...prev.filter((u) => u.user_email !== saved.user_email)])
      setNotice(`User ${record.user_name || record.user_email} has been blocked.`)
    } catch (e) {
      setError(
        e.message?.includes('does not exist')
          ? "Run 'supabase/blocked-users.sql' in Supabase SQL Editor first."
          : `Failed to block user: ${e.message}`,
      )
    }
  }

  async function handleUnblockUser(email) {
    setError(null)
    setNotice(null)
    try {
      await unblockUser(email)
      const norm = (email || '').toLowerCase()
      setBlockedUsers((prev) => prev.filter((u) => (u.user_email || '').toLowerCase() !== norm))
      setNotice(`User ${email} unblocked.`)
    } catch (e) {
      setError(`Failed to unblock user: ${e.message}`)
    }
  }

  async function handleDeleteRecord(id) {
    setError(null)
    try {
      await deleteDeviceVerification(id)
      setRecords((prev) => prev.filter((r) => r.id !== id))
    } catch (e) {
      setError(`Failed to delete record: ${e.message}`)
    }
  }

  return (
    <Sheet label="Device Verifications">
      <Reveal>
        {/* Top Back Link */}
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-ink-3 hover:text-primary transition-colors mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>Back to Admin Dashboard</span>
        </Link>

        {/* Page Title & Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <SectionLabel index={9}>Passkey Licensing</SectionLabel>
            <h1 className="drawing-title mt-2 text-2xl sm:text-4xl">Device Verifications</h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-ink-2 leading-relaxed">
              Every app update verifies with a fresh passkey code. Block an entire app version
              below or block an individual user directly from the device list.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="btn btn-sm btn-line h-10 px-4 w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-rule bg-card-subtle/40 p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Verifications
              </p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-ink leading-none">
                {records.length}
              </p>
              <p className="mt-1.5 text-xs text-ink-3">Passkey logs recorded</p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-pill text-primary">
              <KeyRound className="h-5 w-5" />
            </span>
          </div>

          <div className="rounded-2xl border border-rule bg-card-subtle/40 p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Unique Users
              </p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-ink leading-none">
                {uniqueUsers}
              </p>
              <p className="mt-1.5 text-xs text-ink-3">Verified accounts</p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
              <Users className="h-5 w-5" />
            </span>
          </div>

          <div className="rounded-2xl border border-rule bg-card-subtle/40 p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Active Blocks
              </p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-ink leading-none">
                {blockedVersions.length + blockedUsers.length}
              </p>
              <p className="mt-1.5 text-xs text-ink-3">
                {blockedVersions.length} version{blockedVersions.length === 1 ? '' : 's'} ·{' '}
                {blockedUsers.length} user{blockedUsers.length === 1 ? '' : 's'}
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400">
              <Ban className="h-5 w-5" />
            </span>
          </div>
        </div>
      </Reveal>

      {/* Alerts */}
      {error && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/25 px-4 py-3 text-xs sm:text-sm text-red-800 dark:text-red-300 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="break-words">{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div className="mt-5 rounded-2xl border border-checked/30 bg-checked/10 text-checked px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="break-words">{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Block Version Panel */}
      <div className="mt-6 rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-ink leading-tight">
              Block an App Version
            </h2>
            <p className="mt-0.5 text-xs text-ink-3">
              Blocks <strong className="text-ink-2">all users</strong> running that version and
              prompts them to update immediately.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleBlock(blockCode, blockName, blockReason)
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="block-code">
                Version Code
              </label>
              <input
                id="block-code"
                type="number"
                required
                placeholder="50201"
                value={blockCode}
                onChange={(e) => setBlockCode(e.target.value)}
                className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm font-mono text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="block-name">
                Version Name
              </label>
              <input
                id="block-name"
                type="text"
                placeholder="5.2.1"
                value={blockName}
                onChange={(e) => setBlockName(e.target.value)}
                className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm font-mono text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-6">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="block-reason">
                Message Shown to Users
              </label>
              <input
                id="block-reason"
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={blocking}
                className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Ban className="h-4 w-4 shrink-0" />
                <span>{blocking ? 'Blocking…' : 'Block Version'}</span>
              </button>
            </div>
          </div>
        </form>

        {(blockedVersions.length > 0 || blockedUsers.length > 0) && (
          <div className="pt-4 border-t border-rule/70 grid grid-cols-1 md:grid-cols-2 gap-4">
            {blockedVersions.length > 0 && (
              <div className="space-y-2 min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
                  Blocked Versions (All Users)
                </p>
                <div className="flex flex-wrap gap-2">
                  {blockedVersions.map((b) => (
                    <span
                      key={b.version_code}
                      className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-mono text-red-700 dark:text-red-300"
                    >
                      <Ban className="h-3 w-3 shrink-0" />
                      <span className="font-bold">
                        {b.version_name ? `v${b.version_name} ` : ''}({b.version_code})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUnblock(b.version_code)}
                        className="underline hover:opacity-75 cursor-pointer"
                      >
                        Unblock
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {blockedUsers.length > 0 && (
              <div className="space-y-2 min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
                  Blocked Individual Users
                </p>
                <div className="flex flex-wrap gap-2">
                  {blockedUsers.map((u) => (
                    <span
                      key={u.user_email}
                      className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-mono text-red-700 dark:text-red-300 max-w-full"
                    >
                      <Ban className="h-3 w-3 shrink-0" />
                      <span className="font-bold truncate">{u.user_name || u.user_email}</span>
                      <button
                        type="button"
                        onClick={() => handleUnblockUser(u.user_email)}
                        className="underline hover:opacity-75 cursor-pointer shrink-0"
                      >
                        Unblock
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Verified Devices List */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
            Verified Devices ({filteredRecords.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, version, passkey…"
              className="w-full h-10 rounded-full border border-rule bg-card pl-10 pr-4 text-xs sm:text-sm text-ink placeholder:text-ink-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-card-subtle/60 animate-pulse border border-rule/50" />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="rounded-3xl border border-rule bg-card-subtle/30 p-10 text-center text-sm text-ink-2">
            No device verifications recorded yet.
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredRecords.map((r) => {
              const isVersionBlocked = blockedSet.has(Number(r.version_code))
              const isUserBlocked = blockedUsersSet.has((r.user_email || '').toLowerCase())
              const isBlocked = isVersionBlocked || isUserBlocked

              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-rule bg-card-subtle/35 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors hover:border-primary/30"
                >
                  {/* Left: Avatar + Identity + Metadata Chips */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-pill text-primary font-display text-xs font-extrabold mt-0.5">
                      {getInitials(r.user_name, r.user_email)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm sm:text-base font-bold text-ink leading-tight">
                          {r.user_name?.trim() || r.user_email}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                            isBlocked
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                              : 'bg-primary-pill text-primary'
                          }`}
                        >
                          {isBlocked ? <Ban className="h-3 w-3 shrink-0" /> : <ShieldCheck className="h-3 w-3 shrink-0" />}
                          <span>
                            {isUserBlocked ? 'Blocked User' : isVersionBlocked ? 'Blocked Version' : 'Verified'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-card border border-rule px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                          <Layers className="h-3 w-3 text-primary shrink-0" />
                          <span>
                            v{r.version_name} ({r.version_code})
                          </span>
                        </span>
                      </div>

                      <p className="font-mono text-xs text-ink-3 break-all">
                        {r.user_name?.trim() ? `${r.user_email} · ` : ''}
                        Verified {new Date(r.verified_at).toLocaleString()}
                      </p>

                      <div className="flex flex-wrap gap-2 text-[11px] font-mono text-ink-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-rule/80 select-all break-all max-w-full">
                          <KeyRound className="h-3 w-3 text-primary shrink-0" />
                          <span>{r.passkey_code}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-rule/80 select-all break-all max-w-full">
                          <Smartphone className="h-3 w-3 text-primary shrink-0" />
                          <span>
                            {r.device_id}
                            {r.device_model ? ` · ${r.device_model}` : ''}
                            {r.android_version ? ` (Android ${r.android_version})` : ''}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions aligned consistently */}
                  <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto lg:pl-2">
                    {isUserBlocked ? (
                      <button
                        type="button"
                        onClick={() => handleUnblockUser(r.user_email)}
                        className="btn btn-sm btn-line h-9 flex-1 lg:flex-none px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <span>Unblock User</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBlockUser(r)}
                        className="btn btn-sm btn-line h-9 flex-1 lg:flex-none px-4 text-xs font-semibold text-red-600 dark:text-red-400 hover:border-red-400 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5 shrink-0" />
                        <span>Block User</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(r.id)}
                      className="btn btn-sm btn-line h-9 w-9 p-0 text-ink-3 hover:text-red-600 hover:border-red-400 inline-flex items-center justify-center shrink-0 cursor-pointer"
                      title="Delete record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Sheet>
  )
}
