import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ProfileMenu } from '../components/ProfileMenu';
import { StarRating } from '../components/StarRating';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandLogoIcon, CloseIcon, SearchIcon } from '../components/Icons';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import type { Film } from '../types';

const FALLBACK_TOPICS = ['Drama', 'Action', 'Sci-Fi', 'Komedi', 'Adventure', 'Crime'];

function splitGenres(genre: string | null) {
  return genre
    ? genre
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<Film[]>([]);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchFuzzy, setSearchFuzzy] = useState(false);
  const [trendingTopics, setTrendingTopics] = useState<string[]>([]);
  const searchRequestRef = useRef(0);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const immediateSearchRef = useRef<string | null>(null);

  useEffect(() => {
    setSearchValue(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!searchOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSearchOpen(false);
    }

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || trendingTopics.length > 0) return;

    let active = true;

    apiFetch<{ items: Film[] }>('/films?limit=50&sort=created_at&order=desc')
      .then((data) => {
        if (!active) return;

        const topics = new Set<string>();
        for (const film of data.items) {
          for (const genre of splitGenres(film.genre)) {
            topics.add(genre);
          }
        }

        setTrendingTopics(Array.from(topics).slice(0, 6));
      })
      .catch(() => {
        if (active) setTrendingTopics(FALLBACK_TOPICS);
      });

    return () => {
      active = false;
    };
  }, [searchOpen, trendingTopics.length]);

  async function runSearch(query: string) {
    const requestId = ++searchRequestRef.current;
    setSearchLoading(true);
    setSearchAttempted(true);

    try {
      const data = await apiFetch<{ items: Film[]; fuzzy?: boolean }>(
        `/films?q=${encodeURIComponent(query)}&limit=12&sort=created_at&order=desc`
      );

      if (requestId !== searchRequestRef.current) return;

      setSearchResults(data.items);
      setSearchFuzzy(Boolean(data.fuzzy));
      setSearchError(null);
    } catch (reason: unknown) {
      if (requestId !== searchRequestRef.current) return;
      setSearchError(reason instanceof Error ? reason.message : 'Gagal mencari film');
    } finally {
      if (requestId === searchRequestRef.current) {
        setSearchLoading(false);
      }
    }
  }

  useEffect(() => {
    const query = searchValue.trim();

    if (!searchOpen || query.length < 2) {
      searchRequestRef.current += 1;
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      setSearchResults([]);
      setSearchAttempted(false);
      setSearchLoading(false);
      setSearchError(null);
      setSearchFuzzy(false);
      return;
    }

    searchRequestRef.current += 1;
    setSearchResults([]);
    setSearchAttempted(false);
    setSearchError(null);
    setSearchFuzzy(false);

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }

    if (immediateSearchRef.current === query) {
      void runSearch(query);
    } else {
      searchTimerRef.current = setTimeout(() => {
        searchTimerRef.current = null;
        void runSearch(query);
      }, 3000);
    }

    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      searchRequestRef.current += 1;
    };
  }, [searchValue, searchOpen]);

  function openSearch() {
    setSearchOpen(true);
    setMobileMenuOpen(false);
  }

  function closeSearch() {
    setSearchOpen(false);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    immediateSearchRef.current = null;
    setSearchValue(event.target.value);
  }

  function selectTopic(topic: string) {
    if (topic === searchValue.trim()) {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      void runSearch(topic);
      return;
    }

    immediateSearchRef.current = topic;
    setSearchValue(topic);
  }

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }

    const query = searchValue.trim();
    if (query.length >= 2) {
      void runSearch(query);
    }
  }

  function clearSearch() {
    searchRequestRef.current += 1;
    immediateSearchRef.current = null;
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setSearchValue('');
    setSearchResults([]);
    setSearchAttempted(false);
    setSearchError(null);
    setSearchFuzzy(false);

    if (searchParams.has('q')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
    }
  }

  const topics = trendingTopics.length > 0 ? trendingTopics : FALLBACK_TOPICS;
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

          <div className="topbar-mobile-controls">
            <button
              type="button"
              className="topbar-mobile-icon-btn"
              onClick={openSearch}
              aria-label="Cari film atau serial"
            >
              <SearchIcon width={17} height={17} />
            </button>

            <ThemeToggle />

            <button
              type="button"
              className={`topbar-mobile-icon-btn ${mobileMenuOpen ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen((current) => !current)}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <CloseIcon width={18} height={18} />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  width="18"
                  height="18"
                  aria-hidden="true"
                >
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="search-pill-container search-pill-trigger"
            onClick={openSearch}
            aria-label="Buka pencarian"
          >
            <SearchIcon />
            <span>Cari film atau serial...</span>
          </button>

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
      </header>

      {mobileMenuOpen ? (
        <div
          className="topbar-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        >
          <aside
            className="topbar-mobile-drawer"
            onClick={(event) => event.stopPropagation()}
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

      {searchOpen ? (
        <div
          className="search-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian SeriesVault"
          onClick={closeSearch}
        >
          <div className="search-overlay-panel" onClick={(event) => event.stopPropagation()}>
            <div className="search-overlay-head">
              <Link to="/" className="brand" onClick={closeSearch}>
                <BrandLogoIcon className="brand-logo-svg" />
                <span className="brand-name">
                  Series<span className="brand-name-accent">Vault</span>
                </span>
              </Link>

              <button
                type="button"
                className="search-overlay-close"
                onClick={closeSearch}
                aria-label="Tutup pencarian"
              >
                <CloseIcon width={22} height={22} />
              </button>
            </div>

            <form className="search-overlay-form" onSubmit={handleSearchSubmit}>
              <div className="search-overlay-input">
                <SearchIcon width={20} height={20} />
                <input
                  type="text"
                  value={searchValue}
                  onChange={handleSearchChange}
                  placeholder="Masukkan kata kunci, judul film, atau genre..."
                  aria-label="Cari film atau serial"
                  autoFocus
                />
                {searchValue ? (
                  <button
                    type="button"
                    className="search-overlay-clear"
                    onClick={clearSearch}
                    aria-label="Hapus pencarian"
                  >
                    <CloseIcon width={18} height={18} />
                  </button>
                ) : null}
              </div>
            </form>

            {searchValue.trim().length < 2 ? (
              <section className="search-topics">
                <span className="search-topics-label">Topik populer</span>
                <div className="search-topic-list">
                  {topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      className="search-topic"
                      onClick={() => selectTopic(topic)}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <section className="search-overlay-results">
                {searchError ? <p className="search-results-note">{searchError}</p> : null}

                {!searchError && !searchAttempted ? (
                  <p className="search-results-note">
                    Hasil muncul setelah 3 detik tanpa mengetik, atau langsung tekan Enter.
                  </p>
                ) : null}

                {!searchError && searchAttempted && searchLoading && searchResults.length === 0 ? (
                  <p className="search-results-note">Mencari...</p>
                ) : null}

                {!searchError &&
                searchAttempted &&
                !searchLoading &&
                searchResults.length === 0 ? (
                  <div className="search-empty">
                    <p className="search-empty-title">
                      Tidak ada hasil untuk &ldquo;{searchValue.trim()}&rdquo;.
                    </p>
                    <p className="search-empty-copy">Coba kata kunci lain.</p>
                  </div>
                ) : null}

                {searchFuzzy && searchResults.length > 0 ? (
                  <p className="search-fuzzy-note">Mungkin maksud Anda:</p>
                ) : null}

                {searchResults.length > 0 ? (
                  <div className="search-results-grid">
                    {searchResults.map((film) => (
                      <Link
                        key={film.id}
                        to={`/?film=${film.id}`}
                        className="search-card"
                        onClick={closeSearch}
                      >
                        <img
                          src={film.poster_url || FALLBACK_POSTER}
                          alt={film.title}
                          className="search-card-poster"
                          referrerPolicy="no-referrer"
                          onError={(event) => {
                            event.currentTarget.src = FALLBACK_POSTER;
                          }}
                        />
                        <strong className="search-card-title">{film.title}</strong>
                        <span className="search-card-meta">
                          {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                          {film.release_year ? ` · ${film.release_year}` : ''}
                        </span>
                        <StarRating score={film.average_rating} />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </section>
            )}
          </div>
        </div>
      ) : null}

      <main
        className={
          isAuthPage ? 'public-main-content public-main-content--full' : 'public-main-content'
        }
      >
        <Outlet />
      </main>
    </div>
  );
}
