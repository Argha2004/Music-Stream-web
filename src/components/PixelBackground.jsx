/**
 * PixelBackground
 *
 * Ambient music & Material You visual background layer:
 * - Soft radial dot-grid texture across the viewport
 * - Dynamic ambient mesh gradient glows (emerald, amber, sky, violet)
 * - Floating geometric & music-themed vector shapes (flower widget, radar rings,
 *   rotating vinyl disc, Zuno audio wave ribbons, equalizer bars, music notes,
 *   starbursts, organic pebble, and dot matrices)
 *
 * Designed with pointer-events-none, low opacity, and GPU-accelerated drift
 * so it adds depth without ever distracting from text or controls.
 */

export default function PixelBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0"
    >
      {/* =========================================================================
          0. SUBTLE RADIAL DOT-GRID TEXTURE
      ========================================================================= */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.22]"
        style={{
          backgroundImage: 'radial-gradient(var(--color-ink-3) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 35%, transparent 100%)',
        }}
      />

      {/* =========================================================================
          1. DYNAMIC AMBIENT COLOR BLOOMS
      ========================================================================= */}

      {/* Top-Right: Emerald / Teal Bloom */}
      <div
        className="absolute -top-28 -right-28 w-[380px] sm:w-[580px] h-[380px] sm:h-[580px]
                   rounded-full bg-gradient-to-br from-emerald-400/22 via-teal-300/15 to-transparent
                   dark:from-emerald-500/14 dark:via-teal-600/8 dark:to-transparent
                   blur-[90px] sm:blur-[140px] animate-pixel-pulse-slow will-change-transform"
      />

      {/* Top-Left: Warm Amber Glow */}
      <div
        className="absolute top-10 -left-24 w-[300px] sm:w-[480px] h-[300px] sm:h-[480px]
                   rounded-full bg-gradient-to-tr from-amber-300/16 via-orange-300/10 to-transparent
                   dark:from-amber-500/7 dark:via-orange-900/4 dark:to-transparent
                   blur-[85px] sm:blur-[125px] animate-pixel-pulse-slow will-change-transform"
        style={{ animationDelay: '-4s' }}
      />

      {/* Mid-Right: Sky / Cyan Wash */}
      <div
        className="absolute top-[42%] -right-36 w-[340px] sm:w-[540px] h-[340px] sm:h-[540px]
                   rounded-full bg-gradient-to-bl from-sky-400/15 via-indigo-300/10 to-transparent
                   dark:from-sky-500/10 dark:via-indigo-900/6 dark:to-transparent
                   blur-[100px] sm:blur-[145px] animate-pixel-pulse-slow will-change-transform"
        style={{ animationDelay: '-8s' }}
      />

      {/* Bottom-Left: Emerald Moss Glow */}
      <div
        className="absolute bottom-8 -left-28 w-[360px] sm:w-[540px] h-[360px] sm:h-[540px]
                   rounded-full bg-gradient-to-tr from-emerald-500/15 via-teal-400/10 to-transparent
                   dark:from-emerald-600/11 dark:via-teal-950/6 dark:to-transparent
                   blur-[100px] sm:blur-[145px] animate-pixel-pulse-slow will-change-transform"
        style={{ animationDelay: '-6s' }}
      />

      {/* Lower-Center-Right: Subtle Violet Aura */}
      <div
        className="absolute bottom-[12%] right-[18%] w-[260px] sm:w-[420px] h-[260px] sm:h-[420px]
                   rounded-full bg-gradient-to-tl from-violet-400/10 via-fuchsia-300/6 to-transparent
                   dark:from-violet-600/9 dark:via-indigo-950/5 dark:to-transparent
                   blur-[95px] sm:blur-[135px] animate-pixel-pulse-slow will-change-transform"
        style={{ animationDelay: '-2s' }}
      />

      {/* =========================================================================
          2. PIXEL & MUSIC GEOMETRIC FLOATING ELEMENTS
      ========================================================================= */}

      {/* A: Material You 4-Bulb Flower Widget (Top-Right) */}
      <div className="absolute top-24 right-[5%] sm:right-[9%] hidden sm:block animate-pixel-spin-slow">
        <svg viewBox="0 0 100 100" className="w-24 h-24 sm:w-32 sm:h-32 text-primary/14 dark:text-primary/18">
          <rect x="25" y="25" width="50" height="50" rx="16" fill="currentColor" opacity="0.35" />
          <circle cx="50" cy="22" r="22" fill="currentColor" opacity="0.25" />
          <circle cx="50" cy="78" r="22" fill="currentColor" opacity="0.25" />
          <circle cx="22" cy="50" r="22" fill="currentColor" opacity="0.25" />
          <circle cx="78" cy="50" r="22" fill="currentColor" opacity="0.25" />
          <circle cx="50" cy="50" r="8" fill="var(--color-primary)" opacity="0.45" />
        </svg>
      </div>

      {/* B: Ambient Sound Radar Rings (Top-Left) */}
      <div className="absolute top-32 left-[3%] sm:left-[5%] hidden sm:block animate-pixel-float-1">
        <svg viewBox="0 0 120 120" className="w-20 h-20 sm:w-28 sm:h-28 text-ink-3/25 dark:text-ink-3/18">
          <circle cx="60" cy="60" r="14" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.45" />
          <circle cx="60" cy="60" r="32" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" fill="none" opacity="0.32" />
          <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.2" />
          <circle cx="60" cy="60" r="4" fill="currentColor" opacity="0.55" />
        </svg>
      </div>

      {/* C: Signature Zuno Audio Wave Ribbon (Upper Mid-Left) */}
      <div className="absolute top-[28%] left-[12%] hidden md:block animate-pixel-float-2 opacity-20 dark:opacity-18">
        <svg viewBox="0 0 140 40" fill="none" className="w-36 h-10 text-primary">
          <path
            d="M4,20h18l8,-14l11,28l7,-20l6,12l8,-22l8,20l6,-10l6,6h48"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* D: Floating Music Note (Top-Center-Right) */}
      <div className="absolute top-[22%] right-[24%] hidden lg:block animate-pixel-float-1 opacity-20 dark:opacity-16">
        <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9 text-primary -rotate-12">
          <path d="M16 29V11l16-3v18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="29" r="4" fill="currentColor" />
          <circle cx="28" cy="26" r="4" fill="currentColor" />
        </svg>
      </div>

      {/* E: Material You Glass Pill Capsule (Mid-Right) */}
      <div className="absolute top-[45%] right-[4%] sm:right-[7%] hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/20 dark:border-primary/25 bg-card/40 dark:bg-card/25 backdrop-blur-2xs -rotate-12 animate-pixel-float-2 shadow-2xs">
        <span className="w-1.5 h-1.5 rounded-full bg-primary/70 animate-pulse" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary/70 select-none">
          Material You
        </span>
      </div>

      {/* F: Minimal Equalizer Bars (Mid-Left) */}
      <div className="absolute top-[42%] left-[4%] hidden md:flex items-end gap-1.5 h-12 opacity-22 dark:opacity-18 animate-pixel-float-2">
        {[18, 34, 46, 28, 38, 20].map((h, idx) => (
          <span
            key={idx}
            className="w-1.5 rounded-full bg-primary animate-pulse"
            style={{
              height: `${h}px`,
              animationDelay: `${idx * 160}ms`,
              animationDuration: '1.8s',
            }}
          />
        ))}
      </div>

      {/* G: Organic Pebble / Squircle (Mid-Left Lower) */}
      <div className="absolute top-[56%] left-[5%] hidden lg:block animate-pixel-float-1">
        <div
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-[42%_58%_70%_30%_/_45%_52%_48%_55%]
                     border border-rule/80 dark:border-rule/50 bg-card-subtle/35 dark:bg-card-subtle/20
                     backdrop-blur-2xs rotate-45 shadow-2xs"
        />
      </div>

      {/* H: Slowly Rotating Vinyl Disc Wireframe (Bottom-Left) */}
      <div className="absolute bottom-20 left-[4%] sm:left-[7%] hidden sm:block animate-pixel-spin-slow">
        <svg viewBox="0 0 120 120" fill="none" className="w-28 h-28 sm:w-36 sm:h-36 text-ink-3/18 dark:text-ink-3/14">
          <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="60" cy="60" r="44" stroke="currentColor" strokeWidth="0.9" strokeDasharray="8 6" />
          <circle cx="60" cy="60" r="34" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="60" cy="60" r="24" stroke="currentColor" strokeWidth="0.9" strokeDasharray="5 5" />
          <circle cx="60" cy="60" r="14" stroke="var(--color-primary)" strokeWidth="1.5" opacity="0.6" />
          <circle cx="60" cy="60" r="4" fill="var(--color-primary)" opacity="0.5" />
        </svg>
      </div>

      {/* I: Floating Single Music Note (Mid-Right Lower) */}
      <div className="absolute top-[64%] right-[11%] hidden lg:block animate-pixel-float-2 opacity-18 dark:opacity-15">
        <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 text-primary rotate-12">
          <path d="M18 26V8l10 3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="13.5" cy="26" r="4.5" fill="currentColor" />
        </svg>
      </div>

      {/* J: Pixel 4-Point Diamond Starburst (Lower-Right) */}
      <div className="absolute bottom-36 right-[8%] sm:right-[12%] hidden sm:block animate-pixel-float-2">
        <svg viewBox="0 0 80 80" className="w-10 h-10 sm:w-14 sm:h-14 text-primary/20 dark:text-primary/24">
          <path
            d="M40 0 C40 22 58 40 80 40 C58 40 40 58 40 80 C40 58 22 40 0 40 C22 40 40 22 40 0 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* K: Small Secondary Starburst (Upper-Left Center) */}
      <div className="absolute top-[16%] left-[24%] hidden xl:block animate-pixel-float-1">
        <svg viewBox="0 0 60 60" className="w-6 h-6 text-primary/20 dark:text-primary/25">
          <path
            d="M30 0 C30 16 44 30 60 30 C44 30 30 44 30 60 C30 44 16 30 0 30 C16 30 30 16 30 0 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* L: Secondary Audio Wave Ribbon (Lower-Right) */}
      <div className="absolute bottom-[18%] right-[22%] hidden lg:block animate-pixel-float-1 opacity-16 dark:opacity-14">
        <svg viewBox="0 0 120 36" fill="none" className="w-28 h-9 text-ink-3">
          <path
            d="M2,18h14l6,-12l9,24l6,-18l5,10l7,-16l7,16l5,-8l5,4h40"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* M: Hardware Dot Matrices (Top-Center & Bottom-Right) */}
      <div className="absolute top-28 left-[50%] -translate-x-1/2 hidden xl:grid grid-cols-4 gap-3 opacity-22 dark:opacity-14">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="w-1 h-1 rounded-full bg-primary" />
        ))}
      </div>
      <div className="absolute bottom-14 right-[4%] hidden xl:grid grid-cols-5 gap-2.5 opacity-20 dark:opacity-14">
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} className="w-1 h-1 rounded-full bg-ink-3" />
        ))}
      </div>
    </div>
  )
}
