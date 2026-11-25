import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'sidebar-link active' : 'sidebar-link';

export function UserLayout() {
  const { user } = useAuth();

  return (
    <div className="admin-shell user-shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="sidebar-brand">
          <span className="brand-mark">SV</span>
          <span>
            SeriesVault
            <small>Ruang User</small>
          </span>
        </Link>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={sidebarLinkClass} end>
            Dashboard
          </NavLink>
          <NavLink to="/watchlist" className={sidebarLinkClass}>
            Watchlist
          </NavLink>
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">Ruang kerja</span>
            <strong>{user?.username ?? 'User'}</strong>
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
