import { CalendarCheck, Lock, Search, ShieldCheck, Ticket } from 'lucide-react';
import { GlassVideoHero } from '@/components/ui/glass-video-hero';

const FEATURE_ITEMS = [
  {
    icon: Lock,
    title: 'Atomic Seat Reservations',
    description:
      'PostgreSQL row-level locking ensures seats are reserved accurately with zero overselling under high demand.',
  },
  {
    icon: Search,
    title: 'Multi-Criteria Discovery',
    description:
      'Filter upcoming events instantly by name, venue, category, date range, and ticket price.',
  },
  {
    icon: ShieldCheck,
    title: 'Immutable Pricing & Control',
    description:
      'Your booked total price is locked at checkout, and eligible reservations can be cancelled before showtime.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create Your Account',
    description:
      'Register in seconds as an attendee or organizer to unlock live event listings and bookings.',
  },
  {
    step: '02',
    title: 'Search Upcoming Events',
    description:
      'Explore concerts, conferences, theater, and sports filtered by date, venue, or budget.',
  },
  {
    step: '03',
    title: 'Reserve Seats Instantly',
    description:
      'Pick your ticket count, review the locked total price, and get immediate booking confirmation.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <GlassVideoHero />

      {/* Features Section */}
      <section
        id="features"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Features
          </p>
          <h2 className="mt-3 font-instrument text-4xl tracking-tight text-white sm:text-5xl">
            Built for live events at scale
          </h2>
          <p className="mt-3 font-cabin text-base text-muted-foreground">
            Every ticket reservation is backed by strict transactional guarantees
            and real-time inventory updates.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURE_ITEMS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl transition hover:border-primary/40"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-cabin text-lg font-semibold text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8"
      >
        <div className="rounded-3xl border border-white/10 bg-zinc-900/40 p-8 sm:p-12 backdrop-blur-xl">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              How It Works
            </p>
            <h2 className="mt-2 font-instrument text-3xl tracking-tight text-white sm:text-4xl">
              From discovery to confirmed seat in three steps
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-black/40 p-6"
              >
                <span className="font-cabin text-xs font-bold tracking-widest text-primary">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 font-cabin text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Dark Glassmorphic Footer */}
      <footer className="border-t border-white/10 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 text-zinc-200">
            <Ticket className="h-4 w-4 text-primary" />
            <span className="font-cabin font-semibold">Eventix</span>
            <span className="text-zinc-500">•</span>
            <span className="text-xs text-muted-foreground">
              Event Ticket Booking System
            </span>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarCheck className="h-3.5 w-3.5 text-primary" />
            <span>Real-time PostgreSQL seat inventory</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

