import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import type { PlaylistSummary, UserStats, Film } from '../types';

// Recent watchlist item with poster
type WatchlistFilmEntry = Film & { playlistId: string; playlistName: string };

export function UserDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [recentFilms, setRecentFilms] = useState<WatchlistFilmEntry[]>([]);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [watchlistLoading, setWatchlistLoading] = useState(true);

  useEffect(() => {
    // Fetch stats
    apiFetch<UserStats>('/me/stats')
      .then(setStats)
      .catch((reason: unknown) => {
        setStatsError(reason instanceof Error ? reason.message : 'Gagal memuat statistik');
      });

    // Fetch recent watchlist items: get playlists, then fetch items from the latest
    async function loadRecentFilms() {
      setWatchlistLoading(true);
      try {
        const data = await apiFetch<{ items: PlaylistSummary[] }>('/playlists');
        const playlists = data.items.slice(0, 3); // Most recent 3 playlists

        const filmEntries: WatchlistFilmEntry[] = [];
        for (const pl of playlists) {
          if (filmEntries.length >= 5) break;
          try {
            const detail = await apiFetch<{ playlist: PlaylistSummary; items: Film[] }>(`/playlists/${pl.id}`);
            const remaining = 5 - filmEntries.length;
            for (const film of detail.items.slice(0, remaining)) {
              filmEntries.push({ ...film, playlistId: pl.id, playlistName: pl.name });
            }
          } catch {
            // Skip failed playlist
          }
        }
        setRecentFilms(filmEntries);
      } catch {
        // No watchlists yet — OK
      } finally {
        setWatchlistLoading(false);
      }
    }

    void loadRecentFilms();
  }, []);

  const initial = user?.username?.charAt(0).toUpperCase() ?? '?';

  return (
    <div className="cin-dashboard">

      {/* ── Hero Banner ── */}
      <section className="cin-hero-banner">
        {/* Cinematic film-reel background decoration */}
        <div className="cin-hero-bg-reel" aria-hidden="true" />
        <div className="cin-hero-bg-gradient" aria-hidden="true" />

        <div className="cin-hero-content">
          <h1 className="cin-hero-greeting">
            Halo, <span className="cin-hero-username">{user?.username ?? '…'}</span>
          </h1>
          <p className="cin-hero-sub">
            Selamat datang kembali di SeriesVault.<br />
            Kelola aktivitas menontonmu dengan mudah di sini.
          </p>
        </div>

        {/* Decorative cinema image on right */}
        <div className="cin-hero-deco" aria-hidden="true">
          <div className="cin-hero-deco-reel" />
          <div className="cin-hero-deco-popcorn" />
        </div>
      </section>

      {statsError ? (
        <p className="alert alert-error">{statsError}</p>
      ) : null}

      {/* ── Stats Row ── */}
      <section className="cin-stats-row" aria-label="Statistik akun">
        <article className="cin-stat-card">
          <span className="cin-stat-icon cin-stat-icon--orange">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.playlists : '—'}</strong>
            <span className="cin-stat-label">Watchlist</span>
            <span className="cin-stat-hint">Daftar tontonan pribadimu</span>
          </div>
          <div className="cin-stat-deco" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="currentColor" width="48" height="48" aria-hidden="true">
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
          </div>
        </article>

        <article className="cin-stat-card">
          <span className="cin-stat-icon cin-stat-icon--star">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.ratings : '—'}</strong>
            <span className="cin-stat-label">Rating Diberikan</span>
            <span className="cin-stat-hint">Film yang sudah kamu beri rating</span>
          </div>
          <div className="cin-stat-deco" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="currentColor" width="48" height="48" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </div>
        </article>

        <article className="cin-stat-card">
          <span className="cin-stat-icon cin-stat-icon--comment">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.comments : '—'}</strong>
            <span className="cin-stat-label">Komentar</span>
            <span className="cin-stat-hint">Ulasan yang telah kamu buat</span>
          </div>
          <div className="cin-stat-deco" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="currentColor" width="48" height="48" aria-hidden="true">
              <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
            </svg>
          </div>
        </article>
      </section>

      {/* ── Quick Actions ── */}
      <section className="cin-quick-actions" aria-label="Aksi cepat">
        <Link to="/watchlist" className="cin-quick-card cin-quick-card--orange">
          <span className="cin-quick-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28" aria-hidden="true">
              <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4h-2v-4H9V9h4V5h2v4h4v2z" />
            </svg>
          </span>
          <div className="cin-quick-text">
            <strong>Kelola Watchlist</strong>
            <span>Atur daftar tontonan pribadimu</span>
          </div>
          <span className="cin-quick-arrow">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </Link>

        <Link to="/" className="cin-quick-card cin-quick-card--purple">
          <span className="cin-quick-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28" aria-hidden="true">
              <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
          </span>
          <div className="cin-quick-text">
            <strong>Jelajahi Katalog</strong>
            <span>Temukan film dan serial favoritmu</span>
          </div>
          <span className="cin-quick-arrow">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </Link>
      </section>

      {/* ── Bottom Row: Watchlist Terbaru + Security ── */}
      <div className="cin-bottom-row">
        {/* Watchlist Terbaru */}
        <section className="cin-watchlist-section">
          <div className="cin-section-header">
            <div className="cin-section-title-wrap">
              <span className="cin-section-bar" aria-hidden="true" />
              <h2 className="cin-section-title">Watchlist Terbaru</h2>
            </div>
            <Link to="/watchlist" className="cin-section-more">
              Lihat Semua
              <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </Link>
          </div>

          <div className="cin-poster-row">
            {watchlistLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="cin-poster-card cin-poster-skeleton" aria-hidden="true" />
              ))
            ) : recentFilms.length === 0 ? (
              <div className="cin-watchlist-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="40" height="40" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                </svg>
                <p>Belum ada item di watchlist</p>
                <Link to="/" className="cin-empty-link">Jelajahi katalog →</Link>
              </div>
            ) : (
              recentFilms.map((film) => (
                <div key={film.id} className="cin-poster-card">
                  <img
                    src={film.poster_url || FALLBACK_POSTER}
                    alt={film.title}
                    className="cin-poster-img"
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.currentTarget.src = FALLBACK_POSTER; }}
                  />
                  <div className="cin-poster-overlay">
                    <span className="cin-poster-title">{film.title}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Keamanan Akun */}
        <section className="cin-security-card" aria-label="Keamanan Akun">
          <div className="cin-security-header">
            <span className="cin-security-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </span>
            <h2 className="cin-security-title">Keamanan Akun</h2>
          </div>

          <p className="cin-security-body">
            Sesi disimpan di server dengan cookie HttpOnly, password di-hash bcrypt cost 12,
            dan perubahan data wajib CSRF token. Sesi otomatis berakhir setelah 30 menit tidak aktif,
            dan playlist hanya dapat diakses pemiliknya.
          </p>

          <div className="cin-security-status">
            <span className="cin-security-dot" aria-hidden="true" />
            <span>Akun Anda aman</span>
          </div>
        </section>
      </div>
    </div>
  );
}
