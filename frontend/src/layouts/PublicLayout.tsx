import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandLogoIcon, CloseIcon, SearchIcon } from '../components/Icons';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Sync internal state if URL param changes externally
  useEffect(() => {
    setSearchValue(searchParams.get('q') || '');
  }, [searchParams]);

  // Auto-close mobile menus on route or category change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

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
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
  }

  const isHomeActive = location.pathname === '/' && !searchParams.get('category');
  const isFilmActive = searchParams.get('category') === 'Film';
  const isSerialActive = searchParams.get('category') === 'Serial';
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="app-shell">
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

          {/* Mobile-only compact controls */}
          <div className="topbar-mobile-controls">
            <button
              type="button"
              className={`topbar-mobile-icon-btn ${mobileSearchOpen ? 'active' : ''}`}
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setMobileMenuOpen(false);
              }}
              aria-label="Cari film atau serial"
              aria-expanded={mobileSearchOpen}
            >
              <SearchIcon width={17} height={17} />
            </button>

            <ThemeToggle />

            <button
              type="button"
              className={`topbar-mobile-icon-btn ${mobileMenuOpen ? 'active' : ''}`}
              onClick={() => {
                setMobileMenuOpen((v) => !v);
                setMobileSearchOpen(false);
              }}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <CloseIcon width={18} height={18} />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" width="18" height="18" aria-hidden="true">
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                </svg>
              )}
            </button>
          </div>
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

          <ThemeToggle />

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

        {/* Mobile Expandable Search */}
        {mobileSearchOpen ? (
          <div className="topbar-mobile-search">
            <form className="search-pill-container search-pill-container--mobile" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                className="search-pill-input"
                placeholder="Cari film atau serial..."
                value={searchValue}
                onChange={handleSearchChange}
                aria-label="Cari film atau serial"
                autoFocus
              />
              <button type="submit" className="search-pill-button" aria-label="Cari">
                <SearchIcon />
              </button>
            </form>
          </div>
        ) : null}
      </header>

      {/* Mobile Right-Side Vertical Drawer */}
      {mobileMenuOpen ? (
        <div
          className="topbar-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        >
          <aside
            className="topbar-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Menu navigasi mobile"
          >
            <div className="topbar-mobile-drawer-head">
              <Link to="/" className="brand" onClick={() => setMobileMenuOpen(false)}>
                <BrandLogoIcon className="brand-logo-svg" />
                <span className="brand-name">
                  Series<span className="brand-name-accent">Vault</span>
                </span>
              </Link>
              <button
                type="button"
                className="topbar-mobile-icon-btn"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <nav className="topbar-mobile-nav" aria-label="Navigasi Mobile">
              <span className="topbar-mobile-nav-label">Menu</span>
              <Link
                to="/"
                className={`topbar-mobile-link ${isHomeActive ? 'active' : ''}`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="17" height="17" aria-hidden="true">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" />
                </svg>
                <span>Home</span>
              </Link>
              <Link
                to="/?category=Film"
                className={`topbar-mobile-link ${isFilmActive ? 'active' : ''}`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="17" height="17" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8v2h1v-2h-1zm-2-2H7v4h6v-4zm2 0h1V9h-1v2zm1-4V5h-1v2h1zM5 5v2H4V5h1zm0 4H4v2h1V9zm-1 4h1v2H4v-2z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Film</span>
              </Link>
              <Link
                to="/?category=Serial"
                className={`topbar-mobile-link ${isSerialActive ? 'active' : ''}`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="17" height="17" aria-hidden="true">
                  <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v7a2 2 0 01-2 2h-4l1 2H7l1-2H4a2 2 0 01-2-2V6zm2 0v7h12V6H4z" />
                </svg>
                <span>Serial</span>
              </Link>
              <Link
                to={user ? '/dashboard' : '/login'}
                className="topbar-mobile-link"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="17" height="17" aria-hidden="true">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
                <span>Daftar Saya</span>
              </Link>
            </nav>

            <div className="topbar-mobile-auth">
              {user ? (
                <Link
                  to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                  className="button-pill button-pill-orange topbar-mobile-btn"
                >
                  Dashboard ({user.username})
                </Link>
              ) : (
                <>
                  <Link to="/login" className="button-pill button-pill-ghost topbar-mobile-btn">
                    Login
                  </Link>
                  <Link to="/register" className="button-pill button-pill-orange topbar-mobile-btn">
                    Register
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      <main className={isAuthPage ? 'public-main-content public-main-content--full' : 'public-main-content'}>
        <Outlet />
      </main>
    </div>
  );
}
