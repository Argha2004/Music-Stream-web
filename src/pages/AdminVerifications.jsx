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

export default function AdminVerifications() {
  const [records, setRecords] = useState([])
  const [blockedVersions, setBlockedVersions] = useState([])
  const [blockedUsers, setBlockedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  // Manual block form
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
      setBlockedUsers((prev) => [
        saved,
        ...prev.filter((u) => u.user_email !== saved.user_email),
      ])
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
      const saved = await blockAppVersion({
        versionCode: codeNum,
        versionName,
        reason,
      })
      setBlockedVersions((prev) => {
        const without = prev.filter((b) => Number(b.version_code) !== codeNum)
        return [saved, ...without].sort((a, b) => Number(b.version_code) - Number(a.version_code))
      })
      setBlockCode('')
      setBlockName('')
      setNotice(
        `Version ${versionName ? `v${versionName} ` : ''}(${codeNum}) is now blocked. Affected users will be notified to update.`,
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
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-ink-3 hover:text-primary mb-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Admin Dashboard</span>
            </Link>
            <SectionLabel index={9}>Passkey Licensing</SectionLabel>
            <h1 className="drawing-title mt-2 text-2xl sm:text-4xl">Device Verifications</h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-2 leading-relaxed">
              Every app update generates a fresh passkey code verified with this website. Inspect
              verified devices and block older or unauthorized versions.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="btn btn-sm btn-line shrink-0 flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-rule bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Verifications
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-pill text-primary">
                <KeyRound className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-ink">
              {records.length}
            </p>
            <p className="mt-0.5 text-xs text-ink-3">Passkey logs recorded</p>
          </div>

          <div className="rounded-2xl border border-rule bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Unique Users
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-ink">
              {uniqueUsers}
            </p>
            <p className="mt-0.5 text-xs text-ink-3">Verified accounts</p>
          </div>

          <div className="rounded-2xl border border-rule bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
                Blocked Versions
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/12 text-red-600 dark:text-red-400">
                <Ban className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-ink">
              {blockedVersions.length}
            </p>
            <p className="mt-0.5 text-xs text-ink-3">Forced to update</p>
          </div>
        </div>
      </Reveal>

      {error && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/25 px-4 py-3 text-xs sm:text-sm text-red-800 dark:text-red-300 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mt-5 rounded-2xl border border-checked/30 bg-checked/10 text-checked px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Block Version Control Panel */}
      <div className="mt-6 rounded-3xl border border-rule bg-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-ink leading-tight">
              Block an App Version
            </h2>
            <p className="text-xs text-ink-3">
              Users running a blocked version receive a notification telling them to update.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleBlock(blockCode, blockName, blockReason)
          }}
          className="grid gap-3 sm:grid-cols-[10rem_10rem_1fr_auto] items-end"
        >
          <div>
            <label className="field-label" htmlFor="block-code">
              Version Code
            </label>
            <input
              id="block-code"
              type="number"
              required
              placeholder="50201"
              value={blockCode}
              onChange={(e) => setBlockCode(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="block-name">
              Version Name
            </label>
            <input
              id="block-name"
              type="text"
              placeholder="5.2.1"
              value={blockName}
              onChange={(e) => setBlockName(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="block-reason">
              Message Shown to Users
            </label>
            <input
              id="block-reason"
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              className="field-input"
            />
          </div>
          <button
            type="submit"
            disabled={blocking}
            className="btn btn-sm bg-red-600 text-white hover:bg-red-700 px-5 py-2.5 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {blocking ? 'Blocking...' : 'Block Version'}
          </button>
        </form>

        {blockedVersions.length > 0 && (
          <div className="pt-3 border-t border-rule/60 space-y-2">
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
              Currently Blocked Versions (All Users)
            </p>
            <div className="flex flex-wrap gap-2">
              {blockedVersions.map((b) => (
                <div
                  key={b.version_code}
                  className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-mono text-red-700 dark:text-red-300"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span className="font-bold">
                    {b.version_name ? `v${b.version_name} ` : ''}({b.version_code})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(b.version_code)}
                    className="ml-1 underline hover:opacity-80 cursor-pointer"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {blockedUsers.length > 0 && (
          <div className="pt-3 border-t border-rule/60 space-y-2">
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3">
              Currently Blocked Individual Users
            </p>
            <div className="flex flex-wrap gap-2">
              {blockedUsers.map((u) => (
                <div
                  key={u.user_email}
                  className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-mono text-red-700 dark:text-red-300"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span className="font-bold">{u.user_name || u.user_email}</span>
                  <button
                    type="button"
                    onClick={() => handleUnblockUser(u.user_email)}
                    className="ml-1 underline hover:opacity-80 cursor-pointer"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Verification History */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink">
            Verified Devices ({filteredRecords.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, version, passkey..."
              className="w-full rounded-full border border-rule bg-card pl-10 pr-4 py-2 text-xs sm:text-sm text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-primary/35"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-card-subtle/60 animate-pulse border border-rule/50" />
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
                  className="rounded-2xl border border-rule bg-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-ink">
                        {r.user_name?.trim() || r.user_email}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          isBlocked
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : 'bg-primary-pill text-primary'
                        }`}
                      >
                        {isBlocked ? <Ban className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                        {isUserBlocked ? 'Blocked User' : isVersionBlocked ? 'Blocked Version' : 'Verified'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-card-subtle border border-rule px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                        <Layers className="h-3 w-3 text-primary" />
                        v{r.version_name} ({r.version_code})
                      </span>
                    </div>

                    <p className="font-mono text-xs text-ink-3 break-all">
                      {r.user_name?.trim() ? `${r.user_email} · ` : ''}
                      Verified {new Date(r.verified_at).toLocaleString()}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono text-ink-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card-subtle border border-rule/70 select-all">
                        <KeyRound className="h-3 w-3 text-primary" />
                        {r.passkey_code}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card-subtle border border-rule/70 select-all">
                        <Smartphone className="h-3 w-3 text-primary" />
                        {r.device_id}
                        {r.device_model ? ` · ${r.device_model}` : ''}
                        {r.android_version ? ` (Android ${r.android_version})` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isUserBlocked ? (
                      <button
                        type="button"
                        onClick={() => handleUnblockUser(r.user_email)}
                        className="btn btn-sm btn-line text-xs px-3.5 py-2 whitespace-nowrap cursor-pointer"
                      >
                        Unblock User
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBlockUser(r)}
                        className="btn btn-sm btn-line text-red-600 dark:text-red-400 hover:border-red-400 text-xs px-3.5 py-2 whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>Block User</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(r.id)}
                      className="btn btn-sm btn-line text-ink-3 hover:text-red-600 px-2.5 py-2 cursor-pointer"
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
