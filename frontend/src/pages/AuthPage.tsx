import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import type { Role } from '@/types/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AUTH_HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Real-time seat availability',
    description:
      'See exact ticket counts in real time and reserve your spots in seconds.',
  },
  {
    icon: Lock,
    title: 'Transparent fixed pricing',
    description:
      'Your ticket price is locked at checkout with zero hidden surprises.',
  },
  {
    icon: CalendarCheck,
    title: 'Self-service cancellation',
    description:
      'Cancel confirmed bookings anytime before the event starts.',
  },
];

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { login, register } = useAuth();
  const { search, navigate } = useRouter();

  const isRegister = mode === 'register';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>(() => {
    const params = new URLSearchParams(search);
    return params.get('role')?.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER';
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const roleParam = params.get('role')?.toUpperCase();
    if (roleParam === 'ADMIN' || roleParam === 'USER') {
      setRole(roleParam);
    }
  }, [search]);

  const switchTab = (targetMode: 'login' | 'register') => {
    setFieldErrors({});
    setApiError(null);
    const query = role === 'ADMIN' ? '?role=ADMIN' : '';
    navigate(`/${targetMode}${query}`);
  };

  const validateFields = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (isRegister && name.trim().length === 0) {
      errors.name = 'Full name is required.';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (isRegister && password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    } else if (!isRegister && password.length === 0) {
      errors.password = 'Password is required.';
    }
    return errors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setApiError(null);

    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const authenticatedUser = isRegister
        ? await register(name.trim(), email.trim(), password, role)
        : await login(email.trim(), password);
      navigate(authenticatedUser.role === 'ADMIN' ? '/admin' : '/events', {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to reach server. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-background px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(123,57,252,0.22),_transparent_55%)]"
      />

      <div className="relative z-10 grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/65 shadow-[0_24px_90px_rgba(0,0,0,0.75)] backdrop-blur-xl lg:grid-cols-2">
        {/* Left Panel (Desktop) */}
        <aside className="hidden lg:flex flex-col justify-between border-r border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(123,57,252,0.3),_transparent_60%),#09090b] p-9">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/40 bg-primary/20 text-primary">
                <Ticket className="h-4.5 w-4.5" />
              </span>
              <span className="font-cabin text-lg font-bold tracking-tight text-white">
                Eventix
              </span>
            </div>

            <h2 className="mt-8 font-instrument text-4xl leading-[1.08] tracking-tight text-white">
              Seamless entry to every live{' '}
              <span className="italic text-purple-200">experience</span>
            </h2>
            <p className="mt-3 font-cabin text-sm leading-relaxed text-zinc-300">
              Discover upcoming events, reserve seats in seconds, and manage all
              your passes in one place.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            {AUTH_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-cabin text-sm font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Panel: Sign In / Create Account */}
        <section className="p-7 sm:p-9">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-xl border border-white/10 bg-black/50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => switchTab('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                !isRegister
                  ? 'bg-primary text-white shadow-[0_4px_16px_rgba(123,57,252,0.4)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => switchTab('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                isRegister
                  ? 'bg-primary text-white shadow-[0_4px_16px_rgba(123,57,252,0.4)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mt-6">
            <h1 className="font-instrument text-3xl tracking-tight text-white">
              {isRegister
                ? 'Create your account'
                : role === 'ADMIN'
                  ? 'Organizer Sign In'
                  : 'Welcome back'}
            </h1>
            <p className="mt-1 font-cabin text-xs text-muted-foreground">
              {isRegister
                ? 'Choose Attendee or Organizer to begin.'
                : role === 'ADMIN'
                  ? 'Organizer accounts open directly to your event management dashboard.'
                  : 'Sign in with your email and password.'}
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mt-5 flex items-start justify-between gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{apiError}</span>
              </div>
              <button
                type="button"
                onClick={() => setApiError(null)}
                aria-label="Dismiss error"
                className="rounded p-0.5 text-red-300 hover:bg-red-500/20 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Alex Morgan"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-300">{fieldErrors.name}</p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-zinc-300"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-300">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-zinc-300"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder={
                    isRegister ? 'Minimum 6 characters' : 'Enter your password'
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-300">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {isRegister && (
              <div>
                <span className="block text-xs font-medium text-zinc-300">
                  Account Type
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('USER')}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      role === 'USER'
                        ? 'border-primary bg-primary/20 text-white shadow-[0_4px_18px_rgba(123,57,252,0.28)]'
                        : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <User className="h-3.5 w-3.5 text-primary" />
                      <span>Attendee</span>
                    </div>
                    <span className="mt-1 block text-[10px] text-zinc-400">
                      Book &amp; manage your tickets
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('ADMIN')}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      role === 'ADMIN'
                        ? 'border-primary bg-primary/20 text-white shadow-[0_4px_18px_rgba(123,57,252,0.28)]'
                        : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      <span>Organizer</span>
                    </div>
                    <span className="mt-1 block text-[10px] text-zinc-400">
                      Create events &amp; manage seats
                    </span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_6px_24px_rgba(123,57,252,0.4)] transition hover:bg-[#6a28eb] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>
                {isSubmitting
                  ? isRegister
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isRegister
                    ? role === 'ADMIN'
                      ? 'Create Organizer Account'
                      : 'Create Account'
                    : 'Sign In'}
              </span>
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
