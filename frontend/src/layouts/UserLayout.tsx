import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandLogoIcon } from '../components/Icons';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'cin-sidebar-link active' : 'cin-sidebar-link';

export function UserLayout() {
  const { user } = useAuth();

  return (
    <div className="cin-shell">
      {/* ── Cinematic Sidebar ── */}
      <aside className="cin-sidebar">
        {/* Brand — same as PublicLayout */}
        <Link to="/dashboard" className="brand cin-sidebar-brand" aria-label="SeriesVault Dashboard">
          <BrandLogoIcon className="brand-logo-svg" />
          <span className="brand-name">
            Series<span className="brand-name-accent">Vault</span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="cin-sidebar-nav">
          <NavLink to="/dashboard" className={sidebarLinkClass} end>
            <span className="cin-nav-icon">
              {/* Home icon */}
              <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" />
              </svg>
            </span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/watchlist" className={sidebarLinkClass}>
            <span className="cin-nav-icon">
              {/* Bookmark icon */}
              <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
            </span>
            <span>Watchlist</span>
          </NavLink>
        </nav>

        {/* Footer promo */}
        <div className="cin-sidebar-footer">
          <span className="cin-sidebar-footer-icon">
            <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zm-1 9a1 1 0 100-2 1 1 0 000 2zm0-6a1 1 0 00-1 1v3a1 1 0 102 0V10a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </span>
          <p>Nikmati lebih banyak film dan serial favoritmu di{' '}
            <Link to="/" className="cin-sidebar-footer-link">SeriesVault!</Link>
          </p>
        </div>
      </aside>

      {/* ── Main Area ── */}
      <div className="cin-main">
        <header className="cin-topbar">
          <div className="cin-topbar-left">
            {/* Breadcrumb / context */}
            <span className="cin-topbar-context">Ruang kerja</span>
          </div>
          <div className="cin-topbar-right">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </header>
        <main className="cin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
