import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';

export function PublicLayout() {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">SV</span>
          <span>SeriesVault</span>
        </Link>
        <nav className="topbar-nav">
          <Link to="/" className="nav-link">
            Home
          </Link>
          {user ? (
            <>
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                className="nav-link"
              >
                Dashboard
              </Link>
              <ProfileMenu />
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="button button-primary button-sm">
                Registrasi
              </Link>
            </>
          )}
        </nav>
      </header>
      <main className="public-main">
        <Outlet />
      </main>
    </div>
  );
}
