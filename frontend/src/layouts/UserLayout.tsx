import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandLogoIcon } from '../components/Icons';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'cin-sidebar-link active' : 'cin-sidebar-link';

function getPageContext(pathname: string) {
  if (pathname === '/dashboard') {
    return { section: 'Ruang Kerja', title: 'Dashboard' };
  }
  if (pathname === '/watchlist') {
    return { section: 'Koleksi Pribadi', title: 'Watchlist Saya' };
  }
  if (pathname === '/comments') {
    return { section: 'Aktivitas Saya', title: 'Komentar Saya' };
  }
  if (pathname.startsWith('/watchlist/')) {
    return { section: 'Watchlist Saya', title: 'Detail Koleksi' };
  }
  return { section: 'Ruang Kerja', title: 'SeriesVault' };
}

export function UserLayout() {
  const location = useLocation();
  const context = getPageContext(location.pathname);

  return (
    <div className="cin-shell">
      {/* ── Cinematic Sidebar ── */}
      <aside className="cin-sidebar">
        <Link to="/" className="brand cin-sidebar-brand" aria-label="SeriesVault Home">
          <BrandLogoIcon className="brand-logo-svg" />
          <span className="brand-name">
            Series<span className="brand-name-accent">Vault</span>
          </span>
        </Link>

        {/* Primary User Navigation */}
        <div className="cin-sidebar-group">
          <span className="cin-sidebar-label">Menu Utama</span>
          <nav className="cin-sidebar-nav" aria-label="Navigasi Dashboard">
            <NavLink to="/dashboard" className={sidebarLinkClass} end aria-label="Dashboard" title="Dashboard">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" />
                </svg>
              </span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/watchlist" className={sidebarLinkClass} aria-label="Watchlist Saya" title="Watchlist Saya">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
              </span>
              <span>Watchlist Saya</span>
            </NavLink>

            <NavLink to="/comments" className={sidebarLinkClass} aria-label="Komentar Saya" title="Komentar Saya">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M3 4h14a2 2 0 012 2v8a2 2 0 01-2 2H9l-4.5 3v-3H3a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
              </span>
              <span>Komentar Saya</span>
            </NavLink>
          </nav>
        </div>

        {/* Subtle Security Status Footer */}
        <div className="cin-sidebar-footer">
          <div className="cin-sidebar-security">
            <span className="cin-security-dot" aria-hidden="true" />
            <div>
              <strong>Sesi Aman</strong>
              <span>Playlist bersifat pribadi</span>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Area ── */}
      <div className="cin-main">
        <header className="cin-topbar">
          <div className="cin-topbar-left">
            <span className="cin-topbar-context">{context.section}</span>
            <span className="cin-topbar-sep" aria-hidden="true">/</span>
            <span className="cin-topbar-current">{context.title}</span>
          </div>
          <div className="cin-topbar-right">
            <Link to="/" className="cin-topbar-btn">
              <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Katalog</span>
            </Link>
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
