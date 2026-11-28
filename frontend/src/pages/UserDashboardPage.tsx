import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import { CloseIcon, StarIcon } from '../components/Icons';
import type { Film, PlaylistSummary, UserActivity, UserStats } from '../types';

type WatchlistFilmEntry = Film & { playlistId: string; playlistName: string };

function formatDurationTotal(minutes: number) {
  if (minutes <= 0) return 'Belum ada durasi';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} menit`;
  return mins > 0 ? `${hours}j ${mins}m tontonan` : `${hours} jam tontonan`;
}

function formatShortDate(value: string) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function UserDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<UserStats | null>(null);
  const [activity, setActivity] = useState<UserActivity | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [recentFilms, setRecentFilms] = useState<WatchlistFilmEntry[]>([]);
  const [catalogFilms, setCatalogFilms] = useState<Film[]>([]);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [watchlistLoading, setWatchlistLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Quick Save to Watchlist Modal
  const [saveTarget, setSaveTarget] = useState<Film | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('');
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function loadDashboardData() {
    setWatchlistLoading(true);
    setStatsError(null);

    try {
      const [statsData, activityData, playlistData] = await Promise.all([
        apiFetch<UserStats>('/me/stats'),
        apiFetch<UserActivity>('/me/activity'),
        apiFetch<{ items: PlaylistSummary[] }>('/playlists')
      ]);

      setStats(statsData);
      setActivity(activityData);
      setPlaylists(playlistData.items);

      if (playlistData.items.length > 0 && !selectedPlaylistId) {
        setSelectedPlaylistId(playlistData.items[0].id);
      }

      const topPlaylists = playlistData.items.slice(0, 3);
      const filmEntries: WatchlistFilmEntry[] = [];
      const seenIds = new Set<string>();

      for (const pl of topPlaylists) {
        if (filmEntries.length >= 6) break;
        try {
          const detail = await apiFetch<{ playlist: PlaylistSummary; items: Film[] }>(`/playlists/${pl.id}`);
          for (const film of detail.items) {
            if (filmEntries.length >= 6) break;
            if (seenIds.has(film.id)) continue;
            seenIds.add(film.id);
            filmEntries.push({ ...film, playlistId: pl.id, playlistName: pl.name });
          }
        } catch {
          // Skip playlist if detail fails
        }
      }

      setRecentFilms(filmEntries);
    } catch (reason: unknown) {
      setStatsError(reason instanceof Error ? reason.message : 'Gagal memuat data dashboard');
    } finally {
      setWatchlistLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboardData();

    let active = true;
    setCatalogLoading(true);
    apiFetch<{ items: Film[] }>('/films?limit=24&sort=created_at&order=desc')
      .then((data) => {
        if (active) setCatalogFilms(data.items);
      })
      .catch(() => {
        // Non-fatal
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const recommendedFilms = useMemo(() => {
    const savedIds = new Set(recentFilms.map((f) => f.id));
    return [...catalogFilms]
      .filter((film) => !savedIds.has(film.id))
      .sort((a, b) => b.average_rating - a.average_rating || b.rating_count - a.rating_count)
      .slice(0, 6);
  }, [catalogFilms, recentFilms]);

  async function handleQuickSave() {
    if (!saveTarget || !selectedPlaylistId) return;
    setSaveBusy(true);
    setSaveError(null);

    try {
      const result = await apiFetch<{ added: boolean }>(`/playlists/${selectedPlaylistId}/items`, {
        method: 'POST',
        body: JSON.stringify({ film_id: saveTarget.id })
      });
      const targetName = playlists.find((p) => p.id === selectedPlaylistId)?.name ?? 'watchlist';
      setSaveNotice(
        result.added
          ? `"${saveTarget.title}" ditambahkan ke ${targetName}.`
          : `"${saveTarget.title}" sudah ada di ${targetName}.`
      );
      setSaveTarget(null);
      await loadDashboardData();
    } catch (reason: unknown) {
      setSaveError(reason instanceof Error ? reason.message : 'Gagal menyimpan ke watchlist');
    } finally {
      setSaveBusy(false);
    }
  }

  const savedFilmsCount = stats?.saved_films ?? 0;
  const totalDuration = stats?.total_duration_minutes ?? 0;
  const avgScore = stats?.average_score ?? 0;
  const recentReviews = activity?.recent_reviews ?? [];
  const topGenres = activity?.top_genres ?? [];

  return (
    <div className="cin-dashboard">
      {/* ── Hero Banner ── */}
      <section className="cin-hero-banner cin-hero-banner--v2">
        <div className="cin-hero-bg-reel" aria-hidden="true" />
        <div className="cin-hero-bg-gradient" aria-hidden="true" />

        <div className="cin-hero-content">
          <span className="cin-hero-eyebrow">Ruang Tontonan Pribadi</span>
          <h1 className="cin-hero-greeting">
            Halo, <span className="cin-hero-username">{user?.username ?? '…'}</span>
          </h1>
          <p className="cin-hero-sub">
            {savedFilmsCount > 0
              ? `Kamu menyimpan ${savedFilmsCount} judul di ${stats?.playlists ?? 0} watchlist. Siap melanjutkan maraton tontonanmu?`
              : 'Selamat datang di SeriesVault. Mulai susun watchlist pertamamu dan temukan film serta serial favorit.'}
          </p>
          <div className="cin-hero-actions">
            <Link to="/watchlist" className="cin-btn cin-btn--primary">
              <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
              <span>Kelola Watchlist</span>
            </Link>
            <Link to="/" className="cin-btn cin-btn--ghost">
              <span>Jelajahi Katalog</span>
              <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>
        </div>

        <div className="cin-hero-deco" aria-hidden="true">
          <div className="cin-hero-deco-reel" />
          <div className="cin-hero-deco-popcorn" />
        </div>
      </section>

      {statsError ? <p className="alert alert-error">{statsError}</p> : null}
      {saveNotice ? (
        <div className="cin-toast-banner">
          <span>{saveNotice}</span>
          <button type="button" className="cin-toast-close" onClick={() => setSaveNotice(null)} aria-label="Tutup">
            <CloseIcon width={14} height={14} />
          </button>
        </div>
      ) : null}

      {/* ── Stats Row (4 Cards) ── */}
      <section className="cin-stats-row cin-stats-row--four" aria-label="Statistik akun">
        <Link to="/watchlist" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--orange">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.playlists : '—'}</strong>
            <span className="cin-stat-label">Watchlist</span>
            <span className="cin-stat-hint">Koleksi tontonan pribadi</span>
          </div>
        </Link>

        <Link to="/watchlist" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--blue">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm6 6H7v4h6v-4z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? savedFilmsCount : '—'}</strong>
            <span className="cin-stat-label">Judul Tersimpan</span>
            <span className="cin-stat-hint">{formatDurationTotal(totalDuration)}</span>
          </div>
        </Link>

        <article className="cin-stat-card">
          <span className="cin-stat-icon cin-stat-icon--star">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.ratings : '—'}</strong>
            <span className="cin-stat-label">Rating Diberikan</span>
            <span className="cin-stat-hint">
              {avgScore > 0 ? `Rata-rata ★ ${avgScore.toFixed(1)} / 5` : 'Belum memberi rating'}
            </span>
          </div>
        </article>

        <Link to="/comments" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--comment">
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stats ? stats.comments : '�?"'}</strong>
            <span className="cin-stat-label">Ulasan</span>
            <span className="cin-stat-hint">Klik untuk melihat komentar</span>
          </div>
        </Link>
      </section>

      {/* ── Main 2-Column Dashboard Grid ── */}
      <div className="cin-dash-grid">
        {/* Left Main Column */}
        <div className="cin-dash-main">
          {/* Watchlist Terbaru */}
          <section className="cin-watchlist-section">
            <div className="cin-section-header">
              <div className="cin-section-title-wrap">
                <span className="cin-section-bar" aria-hidden="true" />
                <h2 className="cin-section-title">Watchlist Terbaru</h2>
              </div>
              <Link to="/watchlist" className="cin-section-more">
                Lihat Semua
                <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </Link>
            </div>

            {watchlistLoading ? (
              <div className="cin-poster-grid">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="cin-poster-card-v2 cin-poster-skeleton" aria-hidden="true" />
                ))}
              </div>
            ) : recentFilms.length === 0 ? (
              <div className="cin-watchlist-empty cin-watchlist-empty--rich">
                <div className="cin-empty-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="28" height="28" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
                    />
                  </svg>
                </div>
                <h3>Belum ada film di watchlist</h3>
                <p>Simpan film atau serial dari rekomendasi di bawah atau buat watchlist pertamamu.</p>
                <div className="cin-empty-actions">
                  <Link to="/watchlist" className="cin-btn cin-btn--primary cin-btn--sm">
                    Buat Watchlist
                  </Link>
                  <Link to="/" className="cin-btn cin-btn--ghost cin-btn--sm">
                    Jelajahi Katalog
                  </Link>
                </div>
              </div>
            ) : (
              <div className="cin-poster-grid">
                {recentFilms.map((film) => (
                  <Link
                    key={`${film.playlistId}-${film.id}`}
                    to={`/watchlist/${film.playlistId}`}
                    className="cin-poster-card-v2"
                  >
                    <img
                      src={film.poster_url || FALLBACK_POSTER}
                      alt={film.title}
                      className="cin-poster-img"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                    />
                    <span className="cin-poster-badge-kind">
                      {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                    </span>
                    <span className="cin-poster-badge-rating">
                      <StarIcon width={11} height={11} />
                      {film.average_rating.toFixed(1)}
                    </span>
                    <div className="cin-poster-overlay-v2">
                      <span className="cin-poster-playlist-tag">{film.playlistName}</span>
                      <strong className="cin-poster-title-v2">{film.title}</strong>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Rekomendasi Populer dari Katalog */}
          <section className="cin-watchlist-section">
            <div className="cin-section-header">
              <div className="cin-section-title-wrap">
                <span className="cin-section-bar" aria-hidden="true" />
                <h2 className="cin-section-title">Rekomendasi Populer</h2>
              </div>
              <Link to="/" className="cin-section-more">
                Buka Katalog
                <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </Link>
            </div>

            {catalogLoading ? (
              <div className="cin-rec-grid">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="cin-rec-card cin-poster-skeleton" style={{ minHeight: '112px' }} />
                ))}
              </div>
            ) : recommendedFilms.length === 0 ? (
              <p className="muted">Belum ada rekomendasi katalog tersedia.</p>
            ) : (
              <div className="cin-rec-grid">
                {recommendedFilms.map((film) => (
                  <article key={film.id} className="cin-rec-card">
                    <img
                      src={film.poster_url || FALLBACK_POSTER}
                      alt={film.title}
                      className="cin-rec-poster"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                    />
                    <div className="cin-rec-info">
                      <div className="cin-rec-meta">
                        <span className="cin-pill-tag">
                          {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                        </span>
                        {film.release_year ? <span>{film.release_year}</span> : null}
                        <span className="cin-rec-rating">
                          <StarIcon width={12} height={12} />
                          {film.average_rating.toFixed(1)}
                        </span>
                      </div>
                      <h3 className="cin-rec-title">{film.title}</h3>
                      {film.genre ? <p className="cin-rec-genre">{film.genre}</p> : null}
                      <div className="cin-rec-actions">
                        <button
                          type="button"
                          className="cin-mini-btn cin-mini-btn--primary"
                          onClick={() => {
                            if (playlists.length === 0) {
                              navigate('/watchlist');
                              return;
                            }
                            setSaveError(null);
                            setSelectedPlaylistId(playlists[0].id);
                            setSaveTarget(film);
                          }}
                        >
                          + Watchlist
                        </button>
                        <Link to={`/?film=${film.id}`} className="cin-mini-btn cin-mini-btn--ghost">
                          Detail
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Side Column */}
        <aside className="cin-dash-side">
          {/* Aktivitas Ulasan & Rating */}
          <section className="cin-side-card">
            <div className="cin-side-card-head">
              <h2 className="cin-side-card-title">Aktivitas Terbaru</h2>
              <span className="cin-side-badge">{recentReviews.length}</span>
            </div>

            {watchlistLoading ? (
              <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>Memuat aktivitas...</p>
            ) : recentReviews.length === 0 ? (
              <div className="cin-side-empty">
                <p>Belum ada rating atau ulasan. Mulai beri penilaian pada film yang sudah kamu tonton!</p>
                <Link to="/" className="cin-empty-link">Beri rating sekarang →</Link>
              </div>
            ) : (
              <div className="cin-activity-list">
                {recentReviews.slice(0, 4).map((item) => (
                  <Link
                    key={item.film_id}
                    to={`/?film=${item.film_id}`}
                    className="cin-activity-item"
                  >
                    <img
                      src={item.poster_url || FALLBACK_POSTER}
                      alt={item.film_title}
                      className="cin-activity-thumb"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                    />
                    <div className="cin-activity-body">
                      <div className="cin-activity-top">
                        <strong>{item.film_title}</strong>
                        {item.score ? (
                          <span className="cin-activity-score">
                            <StarIcon width={11} height={11} />
                            {item.score}
                          </span>
                        ) : null}
                      </div>
                      {item.comment_body ? (
                        <p className="cin-activity-snippet">“{item.comment_body}”</p>
                      ) : (
                        <p className="cin-activity-snippet">Memberi rating bintang</p>
                      )}
                      <span className="cin-activity-date">{formatShortDate(item.activity_at)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Selera Genre */}
          <section className="cin-side-card">
            <div className="cin-side-card-head">
              <h2 className="cin-side-card-title">Selera Genre Kamu</h2>
            </div>

            {topGenres.length === 0 ? (
              <div className="cin-side-empty">
                <p>Simpan film ke watchlist atau beri rating untuk melihat ringkasan genre favoritmu.</p>
              </div>
            ) : (
              <div className="cin-genre-list">
                {topGenres.map((genre) => (
                  <div key={genre.name} className="cin-genre-row">
                    <div className="cin-genre-meta">
                      <span>{genre.name}</span>
                      <strong>{genre.percent}%</strong>
                    </div>
                    <div className="cin-genre-track">
                      <div
                        className="cin-genre-fill"
                        style={{ width: `${Math.max(genre.percent, 8)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* ── Quick Save to Watchlist Modal ── */}
      {saveTarget ? (
        <div className="cin-modal-backdrop" onClick={() => !saveBusy && setSaveTarget(null)}>
          <div className="cin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="quick-save-title">
            <div className="cin-modal-head">
              <div>
                <span className="cin-modal-eyebrow">Simpan Cepat</span>
                <h2 id="quick-save-title" className="cin-modal-title">Tambahkan ke Watchlist</h2>
              </div>
              <button
                type="button"
                className="cin-modal-close"
                onClick={() => setSaveTarget(null)}
                disabled={saveBusy}
                aria-label="Tutup"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="cin-modal-film-preview">
              <img
                src={saveTarget.poster_url || FALLBACK_POSTER}
                alt={saveTarget.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_POSTER;
                }}
              />
              <div>
                <strong>{saveTarget.title}</strong>
                <span>
                  {saveTarget.kind === 'SERIES' ? 'Serial' : 'Film'}
                  {saveTarget.release_year ? ` · ${saveTarget.release_year}` : ''}
                </span>
              </div>
            </div>

            {saveError ? <p className="alert alert-error">{saveError}</p> : null}

            <label className="cin-field">
              <span>Pilih Watchlist</span>
              <select
                value={selectedPlaylistId}
                onChange={(e) => setSelectedPlaylistId(e.target.value)}
                disabled={saveBusy}
              >
                {playlists.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name} ({pl.item_count} judul)
                  </option>
                ))}
              </select>
            </label>

            <div className="cin-modal-actions">
              <button
                type="button"
                className="cin-btn cin-btn--ghost"
                onClick={() => setSaveTarget(null)}
                disabled={saveBusy}
              >
                Batal
              </button>
              <button
                type="button"
                className="cin-btn cin-btn--primary"
                onClick={() => void handleQuickSave()}
                disabled={saveBusy || !selectedPlaylistId}
              >
                {saveBusy ? 'Menyimpan...' : 'Simpan ke Watchlist'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
