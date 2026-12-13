import { useEffect } from 'react';
import { NavbarSection2 } from '@/components/ui/navbar-section-2';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { RouterProvider, useRouter } from '@/context/RouterContext';
import { AuthPage } from '@/pages/AuthPage';
import { EventsDashboardPage } from '@/pages/EventsDashboardPage';
import { LandingPage } from '@/pages/LandingPage';

function Part2Placeholder({ title }: { title: string }) {
  const { isAuthenticated } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-10 backdrop-blur-xl">
        <h1 className="font-instrument text-4xl text-white">{title}</h1>
        <p className="mt-2 font-cabin text-sm text-muted-foreground">
          This view is scheduled for Frontend Part 2.
        </p>
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="mt-6 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-[#6a28eb] cursor-pointer"
        >
          Back to Upcoming Events
        </button>
      </div>
    </main>
  );
}

function AppRoutes() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { currentPath, navigate } = useRouter();

  useEffect(() => {
    if (
      isAuthenticated &&
      (currentPath === '/' || currentPath === '/login' || currentPath === '/register')
    ) {
      navigate('/events');
    }
  }, [isAuthenticated, currentPath, navigate]);

  const renderPage = () => {
    switch (currentPath) {
      case '/':
        return isAuthenticated ? null : <LandingPage />;
      case '/login':
        return isAuthenticated ? null : <AuthPage mode="login" />;
      case '/register':
        return isAuthenticated ? null : <AuthPage mode="register" />;
      case '/events':
        return <EventsDashboardPage />;
      case '/bookings':
        return <Part2Placeholder title="My Bookings" />;
      case '/admin':
        return isAdmin ? (
          <Part2Placeholder title="Admin Panel" />
        ) : (
          <EventsDashboardPage />
        );
      default:
        return isAuthenticated ? <EventsDashboardPage /> : <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavbarSection2 />
      {renderPage()}
    </div>
  );
}

function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}

export default App;
