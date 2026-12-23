import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  Smartphone,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  LogIn,
  KeyRound,
  Cpu,
  Layers,
  Copy,
  Check,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { recordDeviceVerification } from '../lib/supabase'
import Sheet from '../components/Sheet'
import Reveal from '../components/Reveal'
import SectionLabel from '../components/SectionLabel'

function DeviceDetailsCard({ deviceId, passkeyCode, versionName, versionCode, deviceModel, androidVersion }) {
  const [copied, setCopied] = useState(false)

  function copyPasskey() {
    if (!passkeyCode) return
    navigator.clipboard?.writeText(passkeyCode).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="mt-5 w-full rounded-2xl border border-rule bg-card p-4 text-left space-y-3">
      {passkeyCode && (
        <div className="rounded-xl bg-primary-pill/60 border border-primary/20 p-3 sm:p-3.5 flex items-center justify-between gap-2.5 min-w-0">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary block">
              One-Time Passkey Code
            </span>
            <span className="mt-0.5 font-mono text-xs sm:text-base font-extrabold tracking-wider text-ink select-all block break-all">
              {passkeyCode}
            </span>
          </div>
          <button
            type="button"
            onClick={copyPasskey}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card border border-rule text-ink-2 hover:text-primary transition-colors cursor-pointer"
            title="Copy passkey code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl bg-card-subtle/70 border border-rule/70 px-3 py-2.5">
          <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
            <Smartphone className="h-3 w-3 text-primary" />
            Device ID
          </span>
          <p className="mt-1 font-mono font-semibold text-ink break-all select-all">{deviceId}</p>
        </div>

        {(versionName || (versionCode && versionCode !== '0')) && (
          <div className="rounded-xl bg-card-subtle/70 border border-rule/70 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
              <Layers className="h-3 w-3 text-primary" />
              App Version
            </span>
            <p className="mt-1 font-mono font-semibold text-ink">
              {versionName ? `v${versionName}` : 'Unknown'}
              {versionCode && versionCode !== '0' ? ` (${versionCode})` : ''}
            </p>
          </div>
        )}

        {(deviceModel || androidVersion) && (
          <div className="rounded-xl bg-card-subtle/70 border border-rule/70 px-3 py-2.5 sm:col-span-2">
            <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-3">
              <Cpu className="h-3 w-3 text-primary" />
              Hardware &amp; OS
            </span>
            <p className="mt-1 font-mono font-semibold text-ink">
              {deviceModel || 'Android Device'}
              {androidVersion ? ` · Android ${androidVersion}` : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AppVerify() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const { session, user, profile, fullName, loading, isApproved, isAdmin, refreshProfile } = useAuth()

  const deviceId = searchParams.get('device_id') || 'Unknown Device'
  const passkeyCode = searchParams.get('passkey') || ''
  const versionCode = searchParams.get('version_code') || '0'
  const versionName = searchParams.get('version_name') || ''
  const deviceModel = searchParams.get('device_model') || ''
  const androidVersion = searchParams.get('android_version') || ''
  const approved = isApproved || isAdmin
  const rejected = profile?.status === 'rejected'

  const [checking, setChecking] = useState(false)
  const [launched, setLaunched] = useState(false)

  const deepLink = session
    ? `zuno://verify?token=${encodeURIComponent(session.access_token || '')}&email=${encodeURIComponent(
        user?.email || ''
      )}&user_id=${encodeURIComponent(user?.id || '')}&device_id=${encodeURIComponent(
        deviceId
      )}&passkey=${encodeURIComponent(passkeyCode)}&version_code=${encodeURIComponent(versionCode)}`
    : ''

  useEffect(() => {
    if (approved && session && deepLink && !launched) {
      setLaunched(true)
      const savePromise =
        user?.id && passkeyCode
          ? recordDeviceVerification({
              userId: user.id,
              userEmail: user.email || '',
              userName: fullName || profile?.full_name || '',
              deviceId,
              passkeyCode,
              versionCode: Number(versionCode) || 0,
              versionName: versionName || 'unknown',
              deviceModel,
              androidVersion,
            }).catch((err) => console.warn('Could not log device verification:', err))
          : Promise.resolve()

      const timer = setTimeout(() => {
        savePromise.finally(() => {
          window.location.href = deepLink
        })
      }, 700)
      return () => clearTimeout(timer)
    }
  }, [
    approved,
    session,
    deepLink,
    launched,
    user,
    fullName,
    profile,
    deviceId,
    passkeyCode,
    versionCode,
    versionName,
    deviceModel,
    androidVersion,
  ])

  async function handleRecheck() {
    setChecking(true)
    await refreshProfile?.()
    setChecking(false)
  }

  return (
    <Sheet label="Device Verification">
      <Reveal className="mx-auto max-w-lg w-full min-w-0">
        <div className="text-center">
          <SectionLabel index={4}>Passkey Verification</SectionLabel>
          <h1 className="drawing-title mt-2 sm:mt-3 text-2xl sm:text-4xl">
            Verify Your Device
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-ink-2 max-w-md mx-auto">
            Each app update uses a fresh passkey code to confirm your approved Zuno account.
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="mt-7 rounded-3xl border border-rule bg-card p-10 text-center shadow-xs">
            <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 font-mono text-xs uppercase tracking-wider text-ink-3">
              Checking authorization…
            </p>
          </div>
        ) : !session ? (
          /* Case 1: Unauthenticated */
          <div className="mt-7 rounded-3xl border border-rule bg-card p-6 sm:p-8 shadow-sm text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-500 ring-1 ring-amber-500/20">
              <KeyRound className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-lg sm:text-xl font-bold text-ink">
              Sign in to continue
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-2 max-w-sm mx-auto">
              Sign in with your approved account to authorize this device and return to Zuno.
            </p>

            <DeviceDetailsCard
              deviceId={deviceId}
              passkeyCode={passkeyCode}
              versionName={versionName}
              versionCode={versionCode}
              deviceModel={deviceModel}
              androidVersion={androidVersion}
            />

            <Link
              to="/login"
              state={{ from: `${location.pathname}${location.search}` }}
              className="btn btn-primary mt-6 w-full py-3.5 text-sm font-bold flex items-center justify-center gap-2"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>Sign In to Verify</span>
            </Link>

            <p className="mt-4 text-xs text-ink-3">
              New to Zuno?{' '}
              <Link to="/signup" className="text-primary font-semibold hover:underline">
                Request access
              </Link>
            </p>
          </div>
        ) : !approved ? (
          /* Case 2: Pending or Rejected */
          <div className="mt-7 rounded-3xl border border-rule bg-card p-6 sm:p-8 shadow-sm text-center">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${
                rejected
                  ? 'bg-red-500/12 text-red-500 ring-red-500/20'
                  : 'bg-amber-500/12 text-amber-500 ring-amber-500/20'
              }`}
            >
              <AlertTriangle className="h-7 w-7" />
            </div>
            <span
              className={`mt-4 inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                rejected
                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {rejected ? 'Access Refused' : 'Approval Pending'}
            </span>
            <h2 className="mt-3 font-display text-lg sm:text-xl font-bold text-ink">
              {rejected ? 'Account Not Approved' : 'Waiting for Developer Approval'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-2 max-w-sm mx-auto">
              {rejected
                ? 'This account was refused and cannot authorize Zuno.'
                : `Signed in as ${fullName || user?.email}. Once approved, refresh below to complete verification.`}
            </p>

            <DeviceDetailsCard
              deviceId={deviceId}
              passkeyCode={passkeyCode}
              versionName={versionName}
              versionCode={versionCode}
              deviceModel={deviceModel}
              androidVersion={androidVersion}
            />

            {!rejected && (
              <button
                type="button"
                onClick={handleRecheck}
                disabled={checking}
                className="btn btn-primary mt-6 w-full py-3.5 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Checking…' : 'Check Approval Status'}</span>
              </button>
            )}
          </div>
        ) : (
          /* Case 3: Approved & Verified */
          <div className="mt-7 rounded-3xl border border-primary/30 bg-card p-6 sm:p-8 shadow-sm text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-pill text-primary ring-1 ring-primary/25">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary-pill px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified
            </span>
            <h2 className="mt-3 font-display text-xl sm:text-2xl font-extrabold text-ink">
              Device Authorized
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-2 max-w-sm mx-auto">
              Welcome <strong className="text-ink">{fullName || user?.email}</strong>. Redirecting you back to Zuno…
            </p>

            <DeviceDetailsCard
              deviceId={deviceId}
              passkeyCode={passkeyCode}
              versionName={versionName}
              versionCode={versionCode}
              deviceModel={deviceModel}
              androidVersion={androidVersion}
            />

            <a
              href={deepLink}
              className="btn btn-primary mt-6 w-full py-3.5 text-sm font-bold flex items-center justify-center gap-2"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span>Return to Zuno</span>
            </a>
          </div>
        )}
      </Reveal>
    </Sheet>
  )
}
