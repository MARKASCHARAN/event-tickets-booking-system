import { useEffect } from 'react';
import { NavbarSection2 } from '@/components/ui/navbar-section-2';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { RouterProvider, useRouter } from '@/context/RouterContext';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AuthPage } from '@/pages/AuthPage';
import { EventsDashboardPage } from '@/pages/EventsDashboardPage';
import { LandingPage } from '@/pages/LandingPage';
import { MyBookingsPage } from '@/pages/MyBookingsPage';

function AppRoutes() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { currentPath, navigate } = useRouter();

  useEffect(() => {
    if (
      isAuthenticated &&
      (currentPath === '/' || currentPath === '/login' || currentPath === '/register')
    ) {
      navigate(isAdmin ? '/admin' : '/events', { replace: true });
    }
  }, [isAuthenticated, isAdmin, currentPath, navigate]);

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
        return <MyBookingsPage />;
      case '/admin':
        return <AdminDashboardPage />;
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
