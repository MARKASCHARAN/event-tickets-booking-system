import { useState } from 'react';
import { LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';

interface NavLinkItem {
  label: string;
  to: string;
  isAdminLink?: boolean;
}

function NotchedCornerLeft() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className="shrink-0"
    >
      <path d="M0 0H16V16C16 7.16344 8.83656 0 0 0Z" fill="#000000" />
    </svg>
  );
}

function NotchedCornerRight() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className="shrink-0"
    >
      <path d="M16 0H0V16C0 7.16344 7.16344 0 16 0Z" fill="#000000" />
    </svg>
  );
}

export function NavbarSection2() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { currentPath, navigate } = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: NavLinkItem[] = isAuthenticated
    ? [
        { label: 'Upcoming Events', to: '/events' },
        { label: 'My Bookings', to: '/bookings' },
        ...(isAdmin
          ? [{ label: 'Admin Panel', to: '/admin', isAdminLink: true }]
          : []),
      ]
    : [
        { label: 'Features', to: '/#features' },
        { label: 'How It Works', to: '/#how-it-works' },
      ];

  const handleNavClick = (to: string) => {
    setMobileMenuOpen(false);
    navigate(to);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#09090b]/80 backdrop-blur-xl border-b border-white/10">
      <div className="mx-auto flex h-16 max-w-7xl items-start justify-between px-4 sm:px-6 lg:px-8">
        {/* Left Brand Logo / Title */}
        <button
          type="button"
          onClick={() => handleNavClick(isAuthenticated ? '/events' : '/')}
          className="mt-3.5 inline-flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/20 border border-primary/40 text-primary transition group-hover:bg-primary group-hover:text-white">
            <Ticket className="h-4.5 w-4.5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-cabin text-base font-bold tracking-tight text-foreground">
              Eventix
            </span>
            <span className="hidden lg:inline text-[11px] font-medium text-muted-foreground">
              Event Ticket Booking System
            </span>
          </span>
        </button>

        {/* Center Floating Notched Black Pill Bar (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-start"
        >
          <NotchedCornerLeft />
          <div
            style={{
              borderBottomLeftRadius: '16px',
              borderBottomRightRadius: '16px',
            }}
            className="flex items-center gap-1 bg-[#000000] px-5 py-3 border-b border-x border-white/12 shadow-[0_12px_36px_rgba(0,0,0,0.75)]"
          >
            {navLinks.map((item) => {
              const isActive =
                item.to === currentPath ||
                (item.to.startsWith('/#') && currentPath === '/');
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive && !item.to.startsWith('/#')
                      ? 'bg-primary text-white shadow-[0_0_18px_rgba(123,57,252,0.5)]'
                      : item.isAdminLink
                        ? 'border border-primary/45 bg-primary/15 text-purple-200 hover:bg-primary/30 hover:text-white'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.isAdminLink && <ShieldCheck className="h-3.5 w-3.5" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <NotchedCornerRight />
        </nav>

        {/* Right Action Area (Desktop) */}
        <div className="mt-3 hidden md:flex items-center gap-2.5">
          {isAuthenticated && user ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-900/90 px-3 py-1.5 text-xs">
                <span className="font-medium text-zinc-100">{user.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    isAdmin
                      ? 'bg-primary/25 text-purple-200 border border-primary/40'
                      : 'bg-zinc-800 text-zinc-300 border border-white/10'
                  }`}
                >
                  {isAdmin && <ShieldCheck className="h-3 w-3" />}
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-secondary px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNavClick('/login?role=ADMIN')}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-purple-200 whitespace-nowrap transition hover:bg-primary/25 hover:text-white cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>Organizer Login</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/login')}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium text-zinc-300 whitespace-nowrap transition hover:text-white cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/register')}
                className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground whitespace-nowrap shadow-[0_4px_20px_rgba(123,57,252,0.4)] transition hover:bg-[#6a28eb] cursor-pointer"
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile Drawer Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="mt-3 inline-flex md:hidden items-center justify-center rounded-xl border border-white/10 bg-zinc-900/90 p-2 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-zinc-950/95 backdrop-blur-xl px-4 py-4 space-y-3">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const isActive = item.to === currentPath;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-primary text-white'
                      : item.isAdminLink
                        ? 'border border-primary/40 bg-primary/15 text-purple-200'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.isAdminLink && <ShieldCheck className="h-4 w-4" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-white/10 pt-3">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-white">{user.name}</span>
                  <span className="rounded-full bg-primary/20 border border-primary/40 px-2 py-0.5 text-[10px] font-semibold uppercase text-purple-200">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleNavClick('/login?role=ADMIN')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/15 py-2.5 text-sm font-semibold text-purple-200 hover:bg-primary/25 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Organizer Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('/login')}
                  className="w-full rounded-xl border border-white/15 bg-secondary py-2.5 text-sm font-medium text-white hover:bg-zinc-700 cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('/register')}
                  className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-[#6a28eb] cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
