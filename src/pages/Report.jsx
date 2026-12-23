import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Bug,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Tag,
  Send,
  ArrowLeft,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Clock,
  Mail,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { submitBugReport, fetchLatestRelease } from '../lib/supabase'
import Sheet from '../components/Sheet'
import Reveal from '../components/Reveal'
import SectionLabel from '../components/SectionLabel'

const CATEGORIES = [
  { id: 'playback', label: 'Playback & Audio' },
  { id: 'equalizer', label: 'Equalizer & Bass' },
  { id: 'lyrics', label: 'Synced Lyrics' },
  { id: 'ui', label: 'UI & Glitches' },
  { id: 'crash', label: 'Crash / Freeze' },
  { id: 'library', label: 'Playlists & Library' },
  { id: 'updates', label: 'In-App Updates' },
  { id: 'other', label: 'Other Issue' },
]

const SEVERITIES = [
  { id: 'low', label: 'Low', desc: 'Minor or cosmetic', dot: 'bg-blue-500' },
  { id: 'medium', label: 'Medium', desc: 'Normal bug', dot: 'bg-amber-500' },
  { id: 'high', label: 'High', desc: 'Feature broken', dot: 'bg-orange-500' },
  { id: 'critical', label: 'Critical', desc: 'Crash / no audio', dot: 'bg-red-500' },
]

export default function Report() {
  const { user } = useAuth()
  const [email, setEmail] = useState('')
  const [category, setCategory] = useState('playback')
  const [severity, setSeverity] = useState('medium')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [stepsToReproduce, setStepsToReproduce] = useState('')
  const [deviceInfo, setDeviceInfo] = useState('')
  const [appVersion, setAppVersion] = useState('5.2.0')

  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user?.email) setEmail(user.email)
  }, [user])

  useEffect(() => {
    fetchLatestRelease()
      .then((rel) => {
        if (rel?.version_name) setAppVersion(rel.version_name)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    try {
      const ua = navigator.userAgent
      if (/Android/i.test(ua)) {
        const match = ua.match(/Android\s+([0-9.]+)/i)
        setDeviceInfo(match ? `Android ${match[1]}` : 'Android device')
      } else {
        setDeviceInfo('Android device')
      }
    } catch {
      setDeviceInfo('Android device')
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    const targetEmail = user?.email || email.trim()
    if (!targetEmail) {
      setError('Please provide your email address so we can notify you once the bug is resolved.')
      return
    }
    if (!title.trim() || !description.trim()) {
      setError('Please fill in both the issue title and detailed description.')
      return
    }

    setSubmitting(true)
    try {
      await submitBugReport({
        user_id: user?.id || null,
        user_email: targetEmail,
        category,
        severity,
        title: title.trim(),
        description: description.trim(),
        steps_to_reproduce: stepsToReproduce.trim() || null,
        device_info: deviceInfo.trim() || null,
        app_version: appVersion.trim() || null,
        status: 'pending',
      })
      setSubmitted(true)
    } catch (err) {
      console.error('Failed to submit bug report:', err)
      setError(
        err.message || 'Unable to submit bug report. Please verify your connection or try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleReset() {
    setTitle('')
    setDescription('')
    setStepsToReproduce('')
    setError(null)
    setSubmitted(false)
  }

  return (
    <Sheet label="Bug Tracker">
      <Reveal>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <SectionLabel index={5}>Feedback &amp; Quality</SectionLabel>
            <h1 className="drawing-title mt-2 text-2xl sm:text-4xl">Report an Issue</h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-ink-2 leading-relaxed">
              Spotted a bug or glitch in Zuno? Send the details straight to the developer dashboard.
              You&apos;ll get an email update as soon as it&apos;s resolved.
            </p>
          </div>
          <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-pill text-primary border border-primary/20">
            <Bug className="h-6 w-6" />
          </div>
        </div>
      </Reveal>

      {submitted ? (
        <div className="mt-8 rounded-3xl border border-primary/30 bg-card-subtle/40 p-6 sm:p-10 text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-primary-pill text-primary flex items-center justify-center mx-auto mb-4 ring-1 ring-primary/20">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
            Report Received
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-ink-2 leading-relaxed">
            Thanks for helping improve Zuno. An email update will be sent to{' '}
            <strong className="text-ink break-all">{user?.email || email}</strong> when this issue
            is resolved.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-primary h-10 px-6 text-xs sm:text-sm font-bold cursor-pointer"
            >
              Submit another report
            </button>
            <Link
              to="/"
              className="btn btn-line h-10 px-6 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Form Column */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-6 lg:p-7 space-y-5 min-w-0"
          >
            {error && (
              <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/25 px-4 py-3 flex items-start gap-2.5 text-red-800 dark:text-red-300 text-xs sm:text-sm">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                Your Email Address <span className="text-primary">*</span>
              </label>
              {user ? (
                <div className="h-11 flex items-center gap-2.5 px-3.5 rounded-xl border border-rule bg-card text-sm font-semibold text-ink min-w-0">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate flex-1">{user.email}</span>
                  <span className="text-[10px] font-mono text-primary font-bold uppercase bg-primary-pill px-2 py-0.5 rounded-full shrink-0">
                    Verified
                  </span>
                </div>
              ) : (
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-2">
                Category <span className="text-primary">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`h-10 px-3 rounded-xl text-xs font-semibold border text-left truncate transition-all cursor-pointer ${
                        active
                          ? 'border-primary bg-primary-pill text-primary-pill-text font-bold ring-1 ring-primary/25'
                          : 'border-rule bg-card text-ink-2 hover:bg-card-hover hover:border-primary/40'
                      }`}
                    >
                      {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Severity */}
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-2">
                Severity
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SEVERITIES.map((sev) => {
                  const active = severity === sev.id
                  return (
                    <button
                      key={sev.id}
                      type="button"
                      onClick={() => setSeverity(sev.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                        active
                          ? 'border-primary bg-primary-pill text-primary-pill-text ring-1 ring-primary/25'
                          : 'border-rule bg-card text-ink-2 hover:bg-card-hover hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${sev.dot}`} />
                        <span>{sev.label}</span>
                      </div>
                      <div className="text-[10px] text-ink-3 mt-1 leading-tight truncate">
                        {sev.desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Device & Version */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Device / Android Version</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pixel 8, Android 15"
                  value={deviceInfo}
                  onChange={(e) => setDeviceInfo(e.target.value)}
                  className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                  <Tag className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>App Version</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5.2.0"
                  value={appVersion}
                  onChange={(e) => setAppVersion(e.target.value)}
                  className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm font-mono text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                Issue Title <span className="text-primary">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Playback stops when screen locks"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-11 rounded-xl border border-rule bg-card px-3.5 text-sm font-semibold text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                Detailed Description <span className="text-primary">*</span>
              </label>
              <textarea
                required
                rows={4}
                placeholder="Describe what happened, what you expected, and any error shown…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y leading-relaxed"
              />
            </div>

            {/* Steps */}
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-ink-3 mb-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-ink-3 shrink-0" />
                <span>Steps to Reproduce (Optional)</span>
              </label>
              <textarea
                rows={3}
                placeholder={'1. Play any track\n2. Lock the screen\n3. Audio pauses after 10 seconds'}
                value={stepsToReproduce}
                onChange={(e) => setStepsToReproduce(e.target.value)}
                className="w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-xs sm:text-sm font-mono text-ink placeholder:text-ink-3/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y leading-relaxed"
              />
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary h-11 w-full sm:w-auto px-7 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{submitting ? 'Submitting…' : 'Submit Bug Report'}</span>
              </button>
            </div>
          </form>

          {/* Tips Sidebar */}
          <aside className="lg:col-span-4 space-y-3 sm:space-y-4 min-w-0">
            <div className="rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-ink font-display font-bold text-sm sm:text-base">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <span>Writing a great report</span>
              </div>
              <ul className="space-y-2 text-xs text-ink-2 leading-relaxed list-disc list-inside">
                <li>Include your phone model and Android version.</li>
                <li>Mention whether the track was from JioSaavn or YouTube Music.</li>
                <li>List the exact steps to repeat the issue.</li>
              </ul>
            </div>

            <div className="rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-ink font-display font-bold text-sm sm:text-base">
                <Clock className="h-4 w-4 text-primary shrink-0" />
                <span>What happens next?</span>
              </div>
              <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
                <div className="flex items-start gap-2">
                  <Mail className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>Your report goes straight to the Admin Dashboard.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>Once fixed, you&apos;ll get an email update with the resolution note.</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </Sheet>
  )
}
