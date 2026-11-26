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
            <NavLink to="/dashboard" className={sidebarLinkClass} end>
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" />
                </svg>
              </span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/watchlist" className={sidebarLinkClass}>
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
              </span>
              <span>Watchlist Saya</span>
            </NavLink>
          </nav>
        </div>

        {/* Catalog Exploration Links */}
        <div className="cin-sidebar-group cin-sidebar-group--explore">
          <span className="cin-sidebar-label">Eksplorasi</span>
          <nav className="cin-sidebar-nav" aria-label="Navigasi Katalog">
            <Link to="/" className="cin-sidebar-link">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <span>Jelajahi Katalog</span>
            </Link>

            <Link to="/?category=Film" className="cin-sidebar-link">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8v2h1v-2h-1zm-2-2H7v4h6v-4zm2 0h1V9h-1v2zm1-4V5h-1v2h1zM5 5v2H4V5h1zm0 4H4v2h1V9zm-1 4h1v2H4v-2z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <span>Film</span>
            </Link>

            <Link to="/?category=Serial" className="cin-sidebar-link">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v7a2 2 0 01-2 2h-4l1 2H7l1-2H4a2 2 0 01-2-2V6zm2 0v7h12V6H4z" />
                </svg>
              </span>
              <span>Serial</span>
            </Link>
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
