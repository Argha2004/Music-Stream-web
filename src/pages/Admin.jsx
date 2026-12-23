import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Bug,
  Bell,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Tag,
  Mail,
  RefreshCw,
  Send,
  X,
  HelpCircle,
  Clock,
  UserX,
  Trash2,
  Search,
  Check,
  ShieldCheck,
} from 'lucide-react'
import {
  fetchProfiles,
  notifyDecision,
  setProfileStatus,
  deleteUserAccount,
  fetchBugReports,
  deleteBugReport,
  notifyReportResolved,
  fetchAppNotifications,
  createAppNotification,
  deleteAppNotification,
} from '../lib/supabase'
import Sheet from '../components/Sheet'
import Reveal from '../components/Reveal'
import SectionLabel from '../components/SectionLabel'

const FILTERS = [
  { id: 'pending', label: 'Undecided' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Refused' },
  { id: 'all', label: 'All' },
]

const REPORT_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'playback', label: 'Playback' },
  { id: 'equalizer', label: 'Equalizer' },
  { id: 'lyrics', label: 'Lyrics' },
  { id: 'ui', label: 'UI' },
  { id: 'crash', label: 'Crash' },
  { id: 'library', label: 'Library' },
  { id: 'other', label: 'Other' },
]

const STATUS_WORD = {
  pending: 'Undecided',
  approved: 'Approved',
  rejected: 'Refused',
}

const SEVERITY_COLORS = {
  critical: 'bg-red-500/12 text-red-700 dark:text-red-400 border-red-500/25',
  high: 'bg-orange-500/12 text-orange-700 dark:text-orange-400 border-orange-500/25',
  medium: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25',
  low: 'bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/25',
}

function getInitials(name, email) {
  const source = (name || email || '?').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return source.slice(0, 2).toUpperCase()
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState('approvals') // 'approvals' | 'reports' | 'notify'

  // Approvals
  const [profiles, setProfiles] = useState([])
  const [filter, setFilter] = useState('pending')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  // Bug Reports
  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportFilter, setReportFilter] = useState('all')
  const [resolvingReport, setResolvingReport] = useState(null)
  const [resolutionNote, setResolutionNote] = useState('')
  const [isResolving, setIsResolving] = useState(false)

  // Refuse User Modal
  const [refusingUser, setRefusingUser] = useState(null)
  const [isRefusing, setIsRefusing] = useState(false)

  // Notify
  const [appNotifs, setAppNotifs] = useState([])
  const [appNotifsLoading, setAppNotifsLoading] = useState(false)
  const [notifTitle, setNotifTitle] = useState('')
  const [notifMessage, setNotifMessage] = useState('')
  const [isSendingNotif, setIsSendingNotif] = useState(false)
  const [deletingNotifId, setDeletingNotifId] = useState(null)

  // Alerts
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const loadProfiles = useCallback(async () => {
    setError(null)
    try {
      setProfiles(await fetchProfiles())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadReports = useCallback(async () => {
    setError(null)
    setReportsLoading(true)
    try {
      setReports(await fetchBugReports())
    } catch (e) {
      setError(
        e.message?.includes('does not exist')
          ? "The 'bug_reports' table is not yet created in Supabase. Run 'supabase/reports.sql' in Supabase SQL Editor."
          : `Could not load reports: ${e.message}`,
      )
    } finally {
      setReportsLoading(false)
    }
  }, [])

  const loadAppNotifs = useCallback(async () => {
    setError(null)
    setAppNotifsLoading(true)
    try {
      setAppNotifs(await fetchAppNotifications())
    } catch (e) {
      setError(
        e.message?.includes('does not exist')
          ? "The 'app_notifications' table is not yet created in Supabase. Run 'supabase/app-notifications.sql' in Supabase SQL Editor."
          : `Could not load notifications: ${e.message}`,
      )
    } finally {
      setAppNotifsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProfiles()
    loadReports()
    loadAppNotifs()
  }, [loadProfiles, loadReports, loadAppNotifs])

  function handleRefresh() {
    if (activeTab === 'approvals') loadProfiles()
    else if (activeTab === 'reports') loadReports()
    else loadAppNotifs()
  }

  async function handleSendNotification(e) {
    e?.preventDefault()
    if (!notifMessage.trim()) return
    setIsSendingNotif(true)
    setError(null)
    setNotice(null)
    try {
      const created = await createAppNotification({
        title: notifTitle.trim() || 'Announcement',
        message: notifMessage.trim(),
      })
      setAppNotifs((prev) => [created, ...prev])
      setNotifTitle('')
      setNotifMessage('')
      setNotice({
        tone: 'ok',
        text: 'Notification sent! Every app user will see it once on their next launch.',
      })
    } catch (err) {
      setError(`Failed to send notification: ${err.message}`)
    } finally {
      setIsSendingNotif(false)
    }
  }

  async function handleDeleteNotification(id) {
    setDeletingNotifId(id)
    setError(null)
    try {
      await deleteAppNotification(id)
      setAppNotifs((prev) => prev.filter((n) => n.id !== id))
    } catch (err) {
      setError(`Failed to delete notification: ${err.message}`)
    } finally {
      setDeletingNotifId(null)
    }
  }

  async function decide(id, email, status) {
    if (status === 'rejected') {
      const target = profiles.find((p) => p.id === id)
      setRefusingUser(target || { id, email, status: 'rejected' })
      return
    }
    setBusyId(id)
    setNotice(null)
    const previous = profiles
    setProfiles((rows) =>
      rows.map((r) => (r.id === id ? { ...r, status, decided_at: new Date().toISOString() } : r)),
    )
    try {
      await setProfileStatus(id, status)
      const mail = await notifyDecision(email, status, id)
      if (mail === 'sent') {
        setNotice({ tone: 'ok', text: `${email} approved — notification email sent.` })
      } else if (mail === 'skipped') {
        setNotice({
          tone: 'warn',
          text: `${email} approved. No email provider configured, so no notification was sent.`,
        })
      } else {
        setNotice({
          tone: 'warn',
          text: `${email} approved, but the notification email failed to send.`,
        })
      }
    } catch (e) {
      setProfiles(previous)
      setError(`Couldn't update: ${e.message}`)
    } finally {
      setBusyId(null)
    }
  }

  async function handleRefuseConfirm() {
    if (!refusingUser) return
    const target = refusingUser
    setIsRefusing(true)
    setBusyId(target.id)
    setError(null)
    setNotice(null)
    try {
      const mail = await notifyDecision(target.email, 'rejected', target.id)
      await deleteUserAccount(target.id)
      setProfiles((rows) => rows.filter((r) => r.id !== target.id))
      const mailNotice =
        mail === 'sent'
          ? 'Rejection notification email sent.'
          : mail === 'skipped'
            ? 'No email provider configured (skipping mail).'
            : 'Email failed to send, but account was deleted.'
      setNotice({
        tone: 'ok',
        text: `Account ${target.email} refused and deleted from database. ${mailNotice}`,
      })
      setRefusingUser(null)
    } catch (e) {
      setError(`Failed to refuse user: ${e.message}`)
    } finally {
      setIsRefusing(false)
      setBusyId(null)
    }
  }

  async function handleResolveSubmit(e) {
    e?.preventDefault()
    if (!resolvingReport) return
    setIsResolving(true)
    setError(null)
    setNotice(null)
    const targetReport = resolvingReport
    try {
      const mailStatus = await notifyReportResolved({
        email: targetReport.user_email,
        reportTitle: targetReport.title,
        category: targetReport.category,
        resolutionNote: resolutionNote.trim() || undefined,
      })
      await deleteBugReport(targetReport.id)
      setReports((prev) => prev.filter((r) => r.id !== targetReport.id))
      const mailMessage =
        mailStatus === 'sent'
          ? 'Email notification sent to user.'
          : mailStatus === 'skipped'
            ? 'No email provider configured (skipping mail).'
            : 'Email failed to send, but report was deleted.'
      setNotice({
        tone: 'ok',
        text: `Resolved "${targetReport.title}" (${targetReport.user_email}). ${mailMessage}`,
      })
      setResolvingReport(null)
      setResolutionNote('')
    } catch (err) {
      setError(`Failed to resolve report: ${err.message}`)
    } finally {
      setIsResolving(false)
    }
  }

  const counts = useMemo(
    () => ({
      pending: profiles.filter((p) => p.status === 'pending').length,
      approved: profiles.filter((p) => p.status === 'approved').length,
      rejected: profiles.filter((p) => p.status === 'rejected').length,
      all: profiles.length,
    }),
    [profiles],
  )

  const visibleProfiles = useMemo(() => {
    const byStatus = filter === 'all' ? profiles : profiles.filter((p) => p.status === filter)
    const q = searchQuery.trim().toLowerCase()
    if (!q) return byStatus
    return byStatus.filter(
      (p) =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q),
    )
  }, [profiles, filter, searchQuery])

  const visibleReports = useMemo(() => {
    if (reportFilter === 'all') return reports
    return reports.filter((r) => r.category === reportFilter)
  }, [reports, reportFilter])

  const sheetLabel =
    activeTab === 'approvals'
      ? 'Approvals Register'
      : activeTab === 'reports'
        ? 'Bug Reports Register'
        : 'In-App Announcements'

  const isRefreshing =
    (activeTab === 'approvals' && loading) ||
    (activeTab === 'reports' && reportsLoading) ||
    (activeTab === 'notify' && appNotifsLoading)

  return (
    <Sheet label={sheetLabel}>
      <Reveal>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <SectionLabel index={8}>Operator control</SectionLabel>
            <h1 className="drawing-title mt-2 text-2xl sm:text-4xl">Admin Dashboard</h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-ink-2 leading-relaxed">
              Manage tester approvals, resolve bug reports, and publish one-time announcements to
              Zuno app users.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            <Link
              to="/admin/verifications"
              className="btn btn-sm btn-primary h-10 px-4 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Verifications</span>
            </Link>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="btn btn-sm btn-line h-10 px-4 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              label: 'Pending',
              value: counts.pending,
              sub: 'Awaiting review',
              icon: Clock,
              tint: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
              onClick: () => {
                setActiveTab('approvals')
                setFilter('pending')
              },
            },
            {
              label: 'Approved',
              value: counts.approved,
              sub: 'Active testers',
              icon: ShieldCheck,
              tint: 'bg-primary-pill text-primary',
              onClick: () => {
                setActiveTab('approvals')
                setFilter('approved')
              },
            },
            {
              label: 'Bug Reports',
              value: reports.length,
              sub: 'Open issues',
              icon: Bug,
              tint: 'bg-red-500/12 text-red-600 dark:text-red-400',
              onClick: () => setActiveTab('reports'),
            },
            {
              label: 'Announcements',
              value: appNotifs.length,
              sub: 'Published popups',
              icon: Bell,
              tint: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
              onClick: () => setActiveTab('notify'),
            },
          ].map((stat) => {
            const Icon = stat.icon
            return (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="text-left rounded-2xl border border-rule bg-card-subtle/40 p-4 sm:p-5 flex items-center justify-between gap-2 transition-all hover:border-primary/40 hover:bg-card-subtle/70 cursor-pointer min-w-0"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3 truncate">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-ink leading-none">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-[11px] sm:text-xs text-ink-3 truncate">{stat.sub}</p>
                </div>
                <span className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${stat.tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </button>
            )
          })}
        </div>

        {/* Segmented Tabs */}
        <div className="mt-6 p-1.5 rounded-2xl bg-card-subtle border border-rule flex gap-1.5 w-full sm:w-fit overflow-x-auto">
          {[
            { id: 'approvals', label: 'Access Approvals', icon: Users, count: counts.pending, hot: false },
            { id: 'reports', label: 'Bug Reports', icon: Bug, count: reports.length, hot: true },
            { id: 'notify', label: 'Notify', icon: Bell, count: appNotifs.length, hot: false },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 flex items-center gap-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'bg-card text-ink shadow-xs border border-rule/80'
                    : 'text-ink-3 hover:text-ink hover:bg-hover border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 text-primary shrink-0" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      tab.hot
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : 'bg-primary-pill text-primary'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Reveal>

      {/* Alerts */}
      {error && (
        <div
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/25 px-4 py-3 text-xs sm:text-sm text-red-800 dark:text-red-300 flex items-start justify-between gap-3"
          role="alert"
        >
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
        <div
          className={`mt-5 rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 ${
            notice.tone === 'ok'
              ? 'border-checked/30 bg-checked/10 text-checked'
              : 'border-stamp/30 bg-stamp/10 text-stamp'
          }`}
          aria-live="polite"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="break-words">{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB A: ACCESS APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => {
                const active = filter === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(f.id)}
                    className={`h-8 inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary text-white shadow-xs'
                        : 'bg-card-subtle border border-rule text-ink-2 hover:bg-hover'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span
                      className={`px-1.5 py-0.25 rounded-full text-[10px] font-mono ${
                        active ? 'bg-white/20 text-white' : 'bg-card text-ink-3'
                      }`}
                    >
                      {counts[f.id]}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or email…"
                className="w-full h-10 rounded-full border border-rule bg-card pl-10 pr-4 text-xs sm:text-sm text-ink placeholder:text-ink-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-card-subtle/60 animate-pulse border border-rule/50" />
              ))}
            </div>
          ) : visibleProfiles.length === 0 ? (
            <div className="rounded-3xl border border-rule bg-card-subtle/30 p-10 text-center">
              <Users className="h-6 w-6 text-ink-3 mx-auto mb-2" />
              <p className="font-display text-base font-bold text-ink">
                {searchQuery ? 'No matching accounts' : filter === 'pending' ? 'All caught up' : `No ${filter} accounts`}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-ink-2">
                {searchQuery ? 'Try clearing your search.' : 'New sign-ups will appear here.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {visibleProfiles.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-rule bg-card-subtle/35 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors hover:border-primary/30"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-pill text-primary font-display text-xs font-extrabold">
                      {getInitials(p.full_name, p.email)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm sm:text-base font-bold text-ink truncate">
                          {p.full_name?.trim() || p.email}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                            p.status === 'approved'
                              ? 'bg-primary-pill text-primary'
                              : p.status === 'rejected'
                                ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {STATUS_WORD[p.status] || p.status}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-ink-3 break-all">
                        {p.full_name?.trim() ? `${p.email} · ` : ''}
                        Requested {new Date(p.requested_at).toLocaleDateString()}
                        {p.decided_at ? ` · decided ${new Date(p.decided_at).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
                    {p.status !== 'approved' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary h-9 flex-1 lg:flex-none px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        disabled={busyId === p.id}
                        onClick={() => decide(p.id, p.email, 'approved')}
                      >
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>Approve</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-line h-9 flex-1 lg:flex-none px-4 text-xs font-semibold cursor-pointer hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
                      disabled={busyId === p.id}
                      onClick={() => setRefusingUser(p)}
                    >
                      {p.status === 'rejected' ? 'Delete' : 'Refuse'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB B: BUG REPORTS */}
      {activeTab === 'reports' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_CATEGORIES.map((cat) => {
              const active = reportFilter === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setReportFilter(cat.id)}
                  className={`h-8 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-card-subtle border border-rule text-ink-2 hover:bg-hover'
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>

          {reportsLoading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-36 rounded-2xl bg-card-subtle/60 animate-pulse border border-rule/50" />
              ))}
            </div>
          ) : visibleReports.length === 0 ? (
            <div className="rounded-3xl border border-rule bg-card-subtle/30 p-10 text-center">
              <CheckCircle2 className="h-6 w-6 text-primary mx-auto mb-2" />
              <p className="font-display text-base font-bold text-ink">No open bug reports</p>
              <p className="mt-1 text-xs sm:text-sm text-ink-2">Everything looks clean right now.</p>
            </div>
          ) : (
            <div className="grid gap-3.5">
              {visibleReports.map((report) => {
                const sevClass = SEVERITY_COLORS[report.severity] || SEVERITY_COLORS.medium
                return (
                  <div
                    key={report.id}
                    className="rounded-2xl border border-rule bg-card-subtle/35 p-4 sm:p-5 space-y-3.5 transition-colors hover:border-primary/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-rule/70">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${sevClass}`}>
                          {report.severity}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-card border border-rule text-ink-2">
                          {report.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-3 break-all">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span>{report.user_email}</span>
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-ink-3 whitespace-nowrap">
                        {new Date(report.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                        {report.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed whitespace-pre-wrap">
                        {report.description}
                      </p>
                    </div>

                    {report.steps_to_reproduce && (
                      <div className="p-3.5 rounded-xl bg-card border border-rule/80">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1">
                          <HelpCircle className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>Steps to reproduce</span>
                        </div>
                        <p className="text-xs text-ink-2 font-mono whitespace-pre-wrap leading-relaxed">
                          {report.steps_to_reproduce}
                        </p>
                      </div>
                    )}

                    <div className="pt-3 border-t border-rule/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3 font-mono min-w-0">
                        {report.device_info && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-rule/80 break-all max-w-full">
                            <Smartphone className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span>{report.device_info}</span>
                          </span>
                        )}
                        {report.app_version && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-rule/80">
                            <Tag className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span>v{report.app_version}</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setResolvingReport(report)
                          setResolutionNote('')
                        }}
                        className="btn btn-sm btn-primary h-9 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ml-auto whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Resolve Bug</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB C: NOTIFY */}
      {activeTab === 'notify' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:gap-5 lg:grid-cols-12 items-start">
            {/* Compose */}
            <form
              onSubmit={handleSendNotification}
              className="lg:col-span-7 rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-pill text-primary">
                  <Bell className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-base sm:text-lg text-ink leading-tight">
                    Compose Notification
                  </h2>
                  <p className="text-xs text-ink-3 mt-0.5">
                    Shown once as a frosted popup to every app user.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="notif-title">
                  Title (optional)
                </label>
                <input
                  id="notif-title"
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Announcement"
                  maxLength={80}
                  className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="notif-message">
                  Notification Paragraph
                </label>
                <textarea
                  id="notif-message"
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="Write the message every app user will see once…"
                  rows={5}
                  required
                  maxLength={1000}
                  className="w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-mono text-ink-3">{notifMessage.length}/1000</span>
                <button
                  type="submit"
                  disabled={isSendingNotif || !notifMessage.trim()}
                  className="btn btn-sm btn-primary h-10 px-5 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5 shrink-0" />
                  <span>{isSendingNotif ? 'Sending…' : 'Send Notification'}</span>
                </button>
              </div>
            </form>

            {/* Preview */}
            <div className="lg:col-span-5 rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-6">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-3.5">
                Live App Preview
              </p>
              <div className="rounded-3xl border border-rule bg-card/90 backdrop-blur-md p-5 shadow-md">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="font-display text-base font-bold text-ink truncate">
                    {notifTitle.trim() || 'Announcement'}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-ink-2 leading-relaxed whitespace-pre-wrap break-words min-h-[4.5rem]">
                  {notifMessage.trim() || 'Your announcement paragraph will appear here inside the Zuno Android app.'}
                </p>
                <div className="mt-4 flex justify-end">
                  <span className="text-xs font-bold text-primary px-2 py-1">Got it</span>
                </div>
              </div>
            </div>
          </div>

          {/* History */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-ink-3">
              Sent History ({appNotifs.length})
            </h3>
            {appNotifsLoading ? (
              <div className="h-24 rounded-2xl bg-card-subtle/60 animate-pulse border border-rule/50" />
            ) : appNotifs.length === 0 ? (
              <div className="rounded-3xl border border-rule bg-card-subtle/30 p-8 text-center text-xs sm:text-sm text-ink-3">
                No notifications sent yet.
              </div>
            ) : (
              <div className="grid gap-3">
                {appNotifs.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-rule bg-card-subtle/35 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display font-bold text-sm sm:text-base text-ink">
                          {n.title || 'Announcement'}
                        </h4>
                        <span className="text-[11px] font-mono text-ink-3">
                          {new Date(n.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-sm text-ink-2 whitespace-pre-wrap leading-relaxed break-words">
                        {n.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingNotifId === n.id}
                      onClick={() => handleDeleteNotification(n.id)}
                      className="btn btn-sm btn-line h-9 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:border-red-400 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{deletingNotifId === n.id ? 'Deleting…' : 'Delete'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Resolve Bug Modal */}
      {resolvingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-rule bg-card p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <h3 className="font-display font-bold text-base sm:text-lg text-ink">
                  Resolve Bug Report
                </h3>
              </div>
              <button type="button" onClick={() => setResolvingReport(null)} className="text-ink-3 hover:text-ink cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleResolveSubmit} className="mt-4 space-y-4">
              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                Emails <strong className="text-ink break-all">{resolvingReport.user_email}</strong>{' '}
                about <strong className="text-ink">“{resolvingReport.title}”</strong> and removes
                the report from the database.
              </p>
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5" htmlFor="resolution-note">
                  Resolution Note (optional)
                </label>
                <textarea
                  id="resolution-note"
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Describe the fix or upcoming version…"
                  className="w-full rounded-xl border border-rule bg-card-subtle px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingReport(null)}
                  disabled={isResolving}
                  className="btn btn-line btn-sm h-10 px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolving}
                  className="btn btn-primary btn-sm h-10 px-5 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5 shrink-0" />
                  <span>{isResolving ? 'Resolving…' : 'Send & Resolve'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refuse User Modal */}
      {refusingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-rule bg-card p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
                  <UserX className="h-4 w-4" />
                </span>
                <h3 className="font-display font-bold text-base sm:text-lg text-ink">
                  Refuse &amp; Delete Account
                </h3>
              </div>
              <button type="button" onClick={() => setRefusingUser(null)} className="text-ink-3 hover:text-ink cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 p-3.5 rounded-2xl bg-red-500/5 border border-red-500/20 text-xs text-ink-2 space-y-1.5">
              <p className="font-bold text-red-600 dark:text-red-400 break-all">
                Target: {refusingUser.full_name?.trim() ? `${refusingUser.full_name} (${refusingUser.email})` : refusingUser.email}
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Sends a rejection email explaining how to re-apply.</li>
                <li>Permanently deletes the account from the database.</li>
                <li>Immediately revokes active sessions and download access.</li>
              </ul>
            </div>
            <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setRefusingUser(null)}
                disabled={isRefusing}
                className="btn btn-line btn-sm h-10 px-4 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRefuseConfirm}
                disabled={isRefusing}
                className="btn btn-sm h-10 bg-red-600 text-white hover:bg-red-700 px-5 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>{isRefusing ? 'Deleting…' : 'Refuse & Delete Account'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  )
}
