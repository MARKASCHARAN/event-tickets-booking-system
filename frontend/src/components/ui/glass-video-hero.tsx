import { useState } from 'react';
import { ArrowRight, Maximize2, Minimize2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from '@/context/RouterContext';

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260210_031346_d87182fb-b0af-4273-84d1-c6fd17d6bf0f.mp4';

export function GlassVideoHero() {
  const { navigate } = useRouter();
  const [isFullBleed, setIsFullBleed] = useState(true);

  return (
    <section
      className={
        isFullBleed
          ? 'relative w-full overflow-hidden bg-background'
          : 'relative px-4 pt-6 pb-8 sm:px-6 lg:px-8 bg-background'
      }
    >
      <div
        className={
          isFullBleed
            ? 'relative w-full min-h-[calc(100vh-4.5rem)] flex items-center justify-center overflow-hidden'
            : 'relative max-w-7xl mx-auto min-h-[560px] sm:min-h-[640px] flex items-center justify-center overflow-hidden rounded-3xl border border-white/15 shadow-[0_25px_80px_rgba(123,57,252,0.18)]'
        }
      >
        {/* Background ambient fallback gradient */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(123,57,252,0.35),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(123,57,252,0.2),_transparent_55%),#09090b]"
        />

        {/* Background looping video */}
        <video
          aria-hidden="true"
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        >
          <source src={HERO_VIDEO_URL} type="video/mp4" />
        </video>

        {/* Dark gradient overlay for crisp text legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-[#09090b]"
        />

        {/* Full-bleed / Fit-to-content toggle */}
        <button
          type="button"
          onClick={() => setIsFullBleed((prev) => !prev)}
          aria-label={isFullBleed ? 'Switch to fit-to-content view' : 'Switch to full-bleed view'}
          title={isFullBleed ? 'Fit to content' : 'Full bleed'}
          className="absolute top-6 right-6 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-2 text-xs font-medium text-zinc-200 backdrop-blur-md transition hover:border-white/30 hover:bg-black/70 hover:text-white cursor-pointer"
        >
          {isFullBleed ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Fit View</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Full Bleed</span>
            </>
          )}
        </button>

        {/* Hero Foreground Content */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="relative z-10 mx-auto max-w-4xl px-6 py-24 text-center sm:px-10"
        >
          {/* Glass Tagline Pill */}
          <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-2 py-1 pr-4 backdrop-blur-md">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-primary-foreground">
              Live
            </span>
            <span className="font-cabin text-xs font-medium text-zinc-200 sm:text-sm">
              Instant Seat Reservation
            </span>
          </div>

          {/* Editorial Serif Headline */}
          <h1 className="font-instrument text-5xl leading-[1.03] tracking-tight text-foreground sm:text-6xl md:text-7xl">
            Book your live event tickets instantly{' '}
            <span className="italic text-white/95">and</span> hassle-free
          </h1>

          {/* Subtext */}
          <p className="mx-auto mt-6 max-w-2xl font-cabin text-base leading-relaxed text-zinc-300 sm:text-lg">
            Browse upcoming concerts, conferences, and shows with real-time seat
            availability, atomic reservations, and effortless booking management.
          </p>

          {/* CTA Buttons */}
          <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_rgba(123,57,252,0.45)] transition hover:bg-[#6a28eb] cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-white/15 bg-secondary/90 px-6 py-3 text-sm font-semibold text-secondary-foreground backdrop-blur-md transition hover:border-white/25 hover:bg-zinc-700/90 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

