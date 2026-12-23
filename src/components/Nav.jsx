import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogIn, LogOut, ShieldCheck } from 'lucide-react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

function ScrollProgress() {
  const { scrollYProgress } = useSpring(useScroll().scrollYProgress, {
    stiffness: 240,
    damping: 40,
    mass: 0.2,
  })

  return (
    <motion.div
      style={{ scaleX: scrollYProgress }}
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary"
      aria-hidden="true"
    />
  )
}

export default function Nav() {
  const [open, setOpen] = useState(false)
  const { user, fullName, signOut, isAdmin } = useAuth()
  const displayName = fullName || user?.email?.split('@')[0] || ''
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function handleSignOut() {
    await signOut()
    setOpen(false)
    navigate('/')
  }

  return (
    <>
      <ScrollProgress />

      <header className="sticky top-0 z-40 bg-sheet/90 backdrop-blur-md transition-colors border-b border-rule/60">
        <div className="container-x">
          <nav aria-label="Main" className="flex h-16 items-center justify-between gap-4">
            {/* Logo: adaptive wave mark + app name (reacts to light/dark theme) */}
            <Link to="/" className="group flex items-center gap-2 text-ink shrink-0">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-7 w-7 transition-transform group-hover:scale-105 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M3,12h2.7l1.8,-7.33l2.4,11.6l1.5,-7.74l1.2,4.94l1.65,-9.2l1.65,8.26l1.35,-4.53l1.35,4h2.4"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap">
                Zuno
              </span>
            </Link>

            {/* Navigation links matching reference pill style */}
            <div className="hidden items-center gap-1 md:flex">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-pill text-primary-pill-text font-semibold shadow-xs'
                      : 'text-ink-2 hover:text-ink hover:bg-hover'
                  }`
                }
              >
                Home
              </NavLink>

              <NavLink
                to="/download"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-pill text-primary-pill-text font-semibold shadow-xs'
                      : 'text-ink-2 hover:text-ink hover:bg-hover'
                  }`
                }
              >
                Downloads
              </NavLink>

              <NavLink
                to="/changelog"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-pill text-primary-pill-text font-semibold shadow-xs'
                      : 'text-ink-2 hover:text-ink hover:bg-hover'
                  }`
                }
              >
                Releases
              </NavLink>

              <NavLink
                to="/docs"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-pill text-primary-pill-text font-semibold shadow-xs'
                      : 'text-ink-2 hover:text-ink hover:bg-hover'
                  }`
                }
              >
                Docs
              </NavLink>

              <NavLink
                to="/report"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-pill text-primary-pill-text font-semibold shadow-xs'
                      : 'text-ink-2 hover:text-ink hover:bg-hover'
                  }`
                }
              >
                Report Bug
              </NavLink>
            </div>

            {/* Right side actions */}
            <div className="hidden items-center gap-3 md:flex shrink-0">
              <ThemeToggle />

              {user ? (
                <div className="flex items-center gap-3">
                  <span
                    className="text-sm font-semibold text-ink whitespace-nowrap"
                    title={user.email}
                  >
                    {displayName}
                  </span>
                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      className="btn btn-sm btn-pill border border-rule hover:border-primary flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>Dashboard</span>
                    </NavLink>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm border border-rule bg-card hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/30 dark:hover:border-red-800 text-ink-2 hover:text-red-600 dark:hover:text-red-400 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
                    onClick={handleSignOut}
                    title="Sign out of your account"
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <>
                  <Link to="/login" className="btn btn-sm btn-quiet flex items-center gap-1.5">
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in
                  </Link>
                  <Link to="/signup" className="btn btn-sm btn-primary">
                    Request access
                  </Link>
                </>
              )}
            </div>

            {/* Mobile menu trigger */}
            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-rule bg-card-subtle text-ink transition-colors hover:border-primary"
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
              >
                {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-x-0 top-16 z-40 border-b border-rule bg-sheet/95 backdrop-blur-xl p-4 sm:p-5 shadow-xl md:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="flex flex-col gap-2">
            <NavLink
              to="/"
              end
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                  isActive ? 'bg-primary-pill text-primary-pill-text' : 'text-ink-2 hover:bg-hover'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/download"
              onClick={() => setOpen(false)}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium text-ink-2 hover:bg-hover"
            >
              Downloads
            </NavLink>
            <NavLink
              to="/changelog"
              onClick={() => setOpen(false)}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium text-ink-2 hover:bg-hover"
            >
              Releases
            </NavLink>
            <NavLink
              to="/docs"
              onClick={() => setOpen(false)}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium text-ink-2 hover:bg-hover"
            >
              Docs
            </NavLink>
            <NavLink
              to="/report"
              onClick={() => setOpen(false)}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium text-ink-2 hover:bg-hover"
            >
              Report Bug
            </NavLink>

            <div className="mt-4 pt-4 border-t border-rule flex flex-col gap-2.5">
              {user ? (
                <>
                  <div className="px-2 py-1 text-sm font-semibold text-ink">
                    {displayName}
                  </div>
                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="btn btn-pill w-full flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Dashboard
                    </NavLink>
                  )}
                  <button
                    type="button"
                    className="btn w-full border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 bg-red-50/50 dark:bg-red-950/20 py-2.5 flex items-center justify-center gap-2 font-medium text-xs rounded-full hover:bg-red-100"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/signup"
                    onClick={() => setOpen(false)}
                    className="btn btn-primary w-full"
                  >
                    Request access
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="btn btn-line w-full"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
