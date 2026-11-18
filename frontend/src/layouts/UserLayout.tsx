import { Link, NavLink, Outlet } from 'react-router-dom';
import { ProfileMenu } from '../components/ProfileMenu';

export function UserLayout() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">SV</span>
          <span>SeriesVault</span>
        </Link>
        <nav className="topbar-nav">
          <NavLink to="/" className="nav-link" end>
            Home
          </NavLink>
          <NavLink to="/dashboard" className="nav-link">
            Dashboard
          </NavLink>
          <span className="nav-link nav-link-muted">Watchlist</span>
          <ProfileMenu />
        </nav>
      </header>
      <main className="user-main">
        <Outlet />
      </main>
    </div>
  );
}
