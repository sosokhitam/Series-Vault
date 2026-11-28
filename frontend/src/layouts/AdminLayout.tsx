import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BrandLogoIcon } from '../components/Icons';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'cin-sidebar-link active' : 'cin-sidebar-link';

function getAdminPageContext(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') {
    return { section: 'Panel Admin', title: 'Dashboard' };
  }
  if (path === '/admin/films') {
    return { section: 'Manajemen Konten', title: 'Film & Serial' };
  }
  if (path === '/admin/comments') {
    return { section: 'Manajemen Konten', title: 'Komentar' };
  }
  if (path === '/admin/users') {
    return { section: 'Manajemen Akses', title: 'Pengguna' };
  }
  if (path === '/admin/audit-logs') {
    return { section: 'Keamanan', title: 'Audit Log' };
  }
  return { section: 'Panel Admin', title: 'SeriesVault' };
}

export function AdminLayout() {
  const location = useLocation();
  const context = getAdminPageContext(location.pathname);

  return (
    <div className="cin-shell">
      <aside className="cin-sidebar">
        <Link to="/admin" className="brand cin-sidebar-brand" aria-label="SeriesVault Admin">
          <BrandLogoIcon className="brand-logo-svg" />
          <span className="brand-name">
            Series<span className="brand-name-accent">Vault</span>
          </span>
        </Link>

        <div className="cin-sidebar-group">
          <span className="cin-sidebar-label">Panel Admin</span>
          <nav className="cin-sidebar-nav" aria-label="Navigasi Admin">
            <NavLink to="/admin" className={sidebarLinkClass} end aria-label="Dashboard" title="Dashboard">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 10h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" />
                </svg>
              </span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/admin/films" className={sidebarLinkClass} aria-label="Film dan Serial" title="Film dan Serial">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8v2H7v-2h8zm-2-2H7v4h6v-4zm2 0h1V9h-1v2zM5 5v2H4V5h1zm0 4H4v2h1V9zm-1 4h1v2H4v-2z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <span>Film &amp; Serial</span>
            </NavLink>

            <NavLink to="/admin/comments" className={sidebarLinkClass} aria-label="Komentar" title="Komentar">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M3 4h14a2 2 0 012 2v8a2 2 0 01-2 2H9l-4.5 3v-3H3a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
              </span>
              <span>Komentar</span>
            </NavLink>

            <NavLink to="/admin/users" className={sidebarLinkClass} aria-label="Pengguna" title="Pengguna">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M9 11a4 4 0 100-8 4 4 0 000 8zm7 8a7 7 0 00-14 0 1 1 0 001 1h12a1 1 0 001-1z" />
                  <path d="M15.5 11a3.5 3.5 0 00-2.2-3.24 5.97 5.97 0 010 6.48A3.5 3.5 0 0015.5 11z" />
                </svg>
              </span>
              <span>Pengguna</span>
            </NavLink>

            <NavLink to="/admin/audit-logs" className={sidebarLinkClass} aria-label="Audit Log" title="Audit Log">
              <span className="cin-nav-icon">
                <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M7 3a2 2 0 00-2 2v11a2 2 0 002 2h6a2 2 0 002-2V5a2 2 0 00-2-2H7z" />
                  <path d="M9 3V2h2v1H9z" />
                  <path d="M8.5 8h5v1.5h-5V8zm0 3h5v1.5h-5V11zm0 3h3v1.5h-3V14z" />
                </svg>
              </span>
              <span>Audit Log</span>
            </NavLink>
          </nav>
        </div>

        <div className="cin-sidebar-footer">
          <div className="cin-sidebar-security">
            <span className="cin-security-dot" aria-hidden="true" />
            <div>
              <strong>Sesi Admin</strong>
              <span>Audit log aktif</span>
            </div>
          </div>
        </div>
      </aside>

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
