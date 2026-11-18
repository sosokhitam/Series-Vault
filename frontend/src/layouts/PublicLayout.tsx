import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';
import { BrandLogoIcon, SearchIcon, MoonIcon } from '../components/Icons';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Sync internal state if URL param changes externally
  useEffect(() => {
    setSearchValue(searchParams.get('q') || '');
  }, [searchParams]);

  function handleSearchChange(e: ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setSearchValue(value);
    const newParams = new URLSearchParams(searchParams);
    if (value.trim()) {
      newParams.set('q', value);
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams, { replace: true });
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (searchValue.trim()) {
      newParams.set('q', searchValue.trim());
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
  }

  function toggleTheme() {
    setIsDarkMode(!isDarkMode);
  }

  const isHomeActive = location.pathname === '/' && !searchParams.get('category');
  const isFilmActive = searchParams.get('category') === 'Film';
  const isSerialActive = searchParams.get('category') === 'Serial';

  return (
    <div className={`app-shell ${isDarkMode ? 'dark-theme' : 'midnight-theme'}`}>
      <header className="topbar">
        <div className="topbar-left">
          <Link to="/" className="brand" aria-label="SeriesVault Home">
            <BrandLogoIcon className="brand-logo-svg" />
            <span className="brand-name">
              Series<span className="brand-name-accent">Vault</span>
            </span>
          </Link>

          <nav className="topbar-nav" aria-label="Main Navigation">
            <Link
              to="/"
              className={`nav-pill ${isHomeActive ? 'nav-pill-active' : ''}`}
            >
              Home
            </Link>
            <Link
              to="/?category=Film"
              className={`nav-pill ${isFilmActive ? 'nav-pill-active' : ''}`}
            >
              Film
            </Link>
            <Link
              to="/?category=Serial"
              className={`nav-pill ${isSerialActive ? 'nav-pill-active' : ''}`}
            >
              Serial
            </Link>
            <Link
              to={user ? '/dashboard' : '/login'}
              className="nav-pill"
              title={user ? 'Buka playlist pribadimu' : 'Masuk untuk membuka playlist'}
            >
              Daftar Saya
            </Link>
          </nav>
        </div>

        <div className="topbar-right">
          <form className="search-pill-container" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              className="search-pill-input"
              placeholder="Cari film atau serial..."
              value={searchValue}
              onChange={handleSearchChange}
              aria-label="Cari film atau serial"
            />
            <button type="submit" className="search-pill-button" aria-label="Cari">
              <SearchIcon />
            </button>
          </form>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={isDarkMode ? 'Mode Gelap (Aktif)' : 'Mode Midnight'}
            aria-label="Ubah tema"
          >
            <MoonIcon />
          </button>

          {user ? (
            <div className="topbar-user-actions">
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                className="button-pill button-pill-ghost"
              >
                Dashboard
              </Link>
              <ProfileMenu />
            </div>
          ) : (
            <div className="topbar-auth-actions">
              <Link to="/login" className="button-pill button-pill-ghost">
                Login
              </Link>
              <Link to="/register" className="button-pill button-pill-orange">
                Register
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="public-main-content">
        <Outlet />
      </main>
    </div>
  );
}
