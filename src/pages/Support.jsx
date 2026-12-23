import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  Heart,
  Smartphone,
  ArrowRight,
  ShieldCheck,
  Server,
  Sparkles,
  Lock,
  LogIn,
  Copy,
  Check,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Sheet from '../components/Sheet'
import Reveal from '../components/Reveal'
import SectionLabel from '../components/SectionLabel'

const UPI_ID = 'arghadeeppakhira-1@oksbi'
const PAYEE_NAME = 'Arghadeep Pakhira'
const PRESET_AMOUNTS = [
  { amt: 20, label: 'Chai' },
  { amt: 50, label: 'Coffee' },
  { amt: 100, label: 'Supporter' },
]

export default function Support() {
  const { user } = useAuth()
  const [selectedAmount, setSelectedAmount] = useState(50)
  const [customAmount, setCustomAmount] = useState('')
  const [isCustom, setIsCustom] = useState(false)
  const [copiedUpi, setCopiedUpi] = useState(false)

  const activeAmount = isCustom ? Number(customAmount) || 0 : selectedAmount

  const upiUri =
    activeAmount > 0
      ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(
          PAYEE_NAME,
        )}&am=${encodeURIComponent(activeAmount)}&cu=INR&tn=${encodeURIComponent('Support Zuno')}`
      : `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(
          PAYEE_NAME,
        )}&cu=INR&tn=${encodeURIComponent('Support Zuno')}`

  function handleSelectPreset(amount) {
    setIsCustom(false)
    setSelectedAmount(amount)
  }

  function handleCustomChange(e) {
    const val = e.target.value.replace(/[^0-9]/g, '')
    setCustomAmount(val)
    setIsCustom(true)
  }

  function handleCopyUpi() {
    navigator.clipboard?.writeText(UPI_ID).catch(() => {})
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 1800)
  }

  return (
    <Sheet label="Support & Donate">
      <Reveal className="max-w-2xl">
        <SectionLabel index={6}>Support Project</SectionLabel>
        <h1 className="drawing-title mt-2 sm:mt-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-ink">
          Support Zuno
        </h1>
        <p className="mt-2 text-xs sm:text-sm lg:text-base text-ink-2 leading-relaxed">
          Zuno is free, private, and ad-free. Contributions help fund hosting, APK distribution,
          testing devices, and ongoing development.
        </p>
      </Reveal>

      <section className="mt-6 sm:mt-10 min-w-0">
        {!user ? (
          <div className="rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/40 p-5 sm:p-10 text-center max-w-lg mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-pill text-primary ring-1 ring-primary/20">
              <Lock className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-primary">
              Authentication Required
            </span>
            <h2 className="mt-1 font-display text-lg sm:text-2xl font-bold text-ink">
              Sign in to support Zuno
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-ink-2 leading-relaxed">
              Sign in with your account to view the UPI QR code and contribute.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
              <Link
                to="/login"
                state={{ from: '/support' }}
                className="btn btn-primary w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span>Sign in to continue</span>
              </Link>
              <Link
                to="/signup"
                className="btn btn-line w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-semibold flex items-center justify-center"
              >
                <span>Request access</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
            {/* Left: Amount Picker */}
            <div className="lg:col-span-7 min-w-0">
              <div className="rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-primary">
                    Step 1 · Choose Amount
                  </span>
                  <span className="rounded-full bg-card border border-rule px-2.5 py-0.5 text-[10px] font-mono font-bold text-ink-3">
                    INR (₹)
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-lg sm:text-2xl font-bold text-ink">
                    Select your contribution
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-2 mt-1">
                    Pick a preset or enter any custom amount.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {PRESET_AMOUNTS.map(({ amt, label }) => {
                    const active = !isCustom && selectedAmount === amt
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleSelectPreset(amt)}
                        className={`flex flex-col items-center justify-center py-3 sm:py-4 px-2 rounded-2xl border transition-all cursor-pointer min-w-0 ${
                          active
                            ? 'border-primary bg-primary-pill ring-2 ring-primary/20 shadow-xs'
                            : 'border-rule bg-card hover:bg-card-hover hover:border-primary/40'
                        }`}
                      >
                        <span
                          className={`font-display text-lg sm:text-2xl font-extrabold ${
                            active ? 'text-primary-pill-text' : 'text-ink'
                          }`}
                        >
                          ₹{amt}
                        </span>
                        <span
                          className={`text-[10px] sm:text-xs font-semibold mt-0.5 truncate max-w-full ${
                            active ? 'text-primary' : 'text-ink-3'
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div>
                  <label htmlFor="custom-amt" className="field-label">
                    Or enter custom amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-sm sm:text-base font-bold text-ink-3">
                      ₹
                    </span>
                    <input
                      id="custom-amt"
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 250"
                      value={customAmount}
                      onChange={handleCustomChange}
                      onFocus={() => setIsCustom(true)}
                      className={`w-full rounded-xl sm:rounded-2xl border pl-8 pr-4 py-2.5 text-sm sm:text-base font-semibold outline-none bg-card transition-all ${
                        isCustom && customAmount
                          ? 'border-primary ring-2 ring-primary/20 text-ink'
                          : 'border-rule text-ink placeholder:text-ink-3/60'
                      }`}
                    />
                  </div>
                </div>

                <div className="block lg:hidden">
                  <a
                    href={upiUri}
                    className="btn btn-primary w-full py-3 flex items-center justify-center gap-2 font-bold text-sm shadow-sm"
                  >
                    <Smartphone className="h-4 w-4 shrink-0" />
                    <span>Pay ₹{activeAmount || 50} via UPI</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </a>
                </div>

                <p className="pt-3 border-t border-rule/60 text-[11px] sm:text-xs text-ink-3 leading-relaxed">
                  <span className="font-semibold text-ink-2">Supported apps:</span> Google Pay,
                  PhonePe, Paytm, BHIM UPI, CRED, Navi &amp; all Indian bank apps.
                </p>
              </div>
            </div>

            {/* Right: QR Code Card */}
            <div className="lg:col-span-5 min-w-0 w-full">
              <div className="rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/40 p-4 sm:p-6 flex flex-col items-center">
                <div className="w-full flex items-center justify-between pb-3 border-b border-rule gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-primary animate-pulse shrink-0" />
                    <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-ink truncate">
                      Scan &amp; Pay
                    </span>
                  </div>
                  <span className="font-display text-xs font-extrabold text-primary bg-primary-pill px-2.5 py-0.5 rounded-full border border-primary/20 shrink-0">
                    {activeAmount > 0 ? `₹${activeAmount}` : 'Any'}
                  </span>
                </div>

                <div className="mt-4 sm:mt-5 p-3 sm:p-4 rounded-2xl bg-white border border-black/10 shadow-sm w-full max-w-[200px] sm:max-w-[228px] aspect-square flex items-center justify-center">
                  <QRCodeSVG
                    value={upiUri}
                    size={200}
                    level="M"
                    includeMargin={false}
                    fgColor="#111827"
                    bgColor="#ffffff"
                    className="w-full h-full"
                  />
                </div>

                <div className="mt-4 w-full rounded-xl bg-card border border-rule px-3 py-2.5 flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3">
                      {PAYEE_NAME}
                    </p>
                    <p className="font-mono text-xs font-semibold text-ink break-all select-all">
                      {UPI_ID}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card-subtle border border-rule text-ink-2 hover:text-primary transition-colors cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <a
                  href={upiUri}
                  className="btn btn-primary w-full mt-4 py-3 hidden lg:flex items-center justify-center gap-2 font-bold text-sm"
                >
                  <Smartphone className="h-4 w-4 shrink-0" />
                  <span>Pay ₹{activeAmount || 50} via UPI App</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Where support goes */}
        <div className="mt-6 sm:mt-10 rounded-2xl sm:rounded-3xl border border-rule bg-card-subtle/30 p-4 sm:p-7">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-primary fill-primary shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold text-ink">
              Where does your support go?
            </h3>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-rule/80 bg-card p-3.5 sm:p-4">
              <div className="flex items-center gap-2 text-ink font-bold text-xs sm:text-sm">
                <Server className="h-4 w-4 text-primary shrink-0" />
                <span>Hosting &amp; Storage</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-2 leading-relaxed">
                Funds Cloudflare R2 APK distribution and real-time in-app update checks.
              </p>
            </div>
            <div className="rounded-2xl border border-rule/80 bg-card p-3.5 sm:p-4">
              <div className="flex items-center gap-2 text-ink font-bold text-xs sm:text-sm">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <span>100% Ad &amp; Tracker Free</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-2 leading-relaxed">
                Keeps Zuno free of ads, tracking SDKs, and data monetization.
              </p>
            </div>
            <div className="rounded-2xl border border-rule/80 bg-card p-3.5 sm:p-4">
              <div className="flex items-center gap-2 text-ink font-bold text-xs sm:text-sm">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <span>Active Development</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-2 leading-relaxed">
                Supports new features, audio tuning, testing devices, and faster bug fixes.
              </p>
            </div>
          </div>
        </div>
      </section>
    </Sheet>
  )
}
