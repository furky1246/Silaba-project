import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getRouteMeta } from '../../config/navigation';
import { Sidebar } from './Sidebar';

export function MainLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const routeMeta = getRouteMeta(location.pathname);
  const displayUsername = user?.username ?? 'pemilik';

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex overflow-x-hidden">
      <Sidebar
        username={displayUsername}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 bg-surface border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 -ml-2 rounded-control text-text-secondary hover:bg-canvas hover:text-text-primary transition-colors lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              {routeMeta.section && (
                <p className="text-[11px] leading-[13px] font-semibold uppercase tracking-[0.05em] text-text-secondary truncate">
                  {routeMeta.section}
                </p>
              )}
              <h1 className="text-[17px] leading-[22px] font-bold tracking-[-0.02em] text-text-primary truncate">
                {routeMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-control bg-canvas border border-border-subtle">
              <span
                className="h-2 w-2 rounded-full bg-success shrink-0"
                aria-hidden="true"
              />
              <span className="text-[12px] leading-[16px] font-medium text-text-secondary">
                Pemilik Usaha
              </span>
              <span className="text-[12px] leading-[16px] font-semibold text-text-primary">
                ({displayUsername})
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label="Logout dari aplikasi"
              className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-[13px] leading-[18px] font-semibold text-text-secondary hover:border-danger-border hover:bg-danger-soft hover:text-danger disabled:opacity-60 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
