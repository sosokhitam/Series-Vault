import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import type { MouseEvent } from 'react';
import { useAuth } from '../auth/AuthContext';

export function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return null;
  }

  const dashboardPath = user.role === 'ADMIN' ? '/admin' : '/dashboard';
  const initial = user.username.charAt(0).toUpperCase();

  function closeMenu(event: MouseEvent<HTMLElement>) {
    const details = event.currentTarget.closest('details');
    if (details) {
      details.open = false;
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <details className="profile">
      <summary className="profile-trigger">
        <span className="avatar">{initial}</span>
        <span className="profile-text">
          <strong>{user.username}</strong>
          <small>{user.role === 'ADMIN' ? 'Administrator' : 'User'}</small>
        </span>
      </summary>
      <div className="profile-menu">
        <Link to={dashboardPath} onClick={closeMenu}>
          Dashboard
        </Link>
        <Link to="/" onClick={closeMenu}>
          Halaman utama
        </Link>
        <button
          type="button"
          onClick={(event) => {
            closeMenu(event);
            void handleLogout();
          }}
        >
          Logout
        </button>
      </div>
    </details>
  );
}
