import { Link, NavLink, Outlet } from 'react-router-dom';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'sidebar-link active' : 'sidebar-link';

export function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Link to="/admin" className="sidebar-brand">
          <span className="brand-mark">SV</span>
          <span>
            SeriesVault
            <small>Panel Admin</small>
          </span>
        </Link>

        <nav className="sidebar-nav">
          <NavLink to="/admin" className={sidebarLinkClass} end>
            Dashboard
          </NavLink>
          <NavLink to="/admin/films" className={sidebarLinkClass}>
            Film &amp; Serial
          </NavLink>
          <NavLink to="/admin/users" className={sidebarLinkClass}>
            Pengguna
          </NavLink>
          <NavLink to="/admin/audit-logs" className={sidebarLinkClass}>
            Audit Log
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <Link to="/">Lihat situs publik</Link>
          <span>v0.2.0</span>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">Ruang kerja</span>
            <strong>Administrator</strong>
          </div>
          <div className="topbar-user-actions">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
