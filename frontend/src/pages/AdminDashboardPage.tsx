import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import type { AdminStats, AuditLog, Film } from '../types';

type AuditResponse = {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
  actions: string[];
};

type FilmResponse = {
  items: Film[];
  total: number;
};

type ActionTone = 'good' | 'danger' | 'info' | 'neutral';

const RECENT_LOG_LIMIT = 5;
const RECENT_FILM_LIMIT = 5;

function formatRelativeTime(value: string) {
  const date = new Date(value);
  const elapsed = Date.now() - date.getTime();

  if (!Number.isFinite(elapsed)) return '—';

  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function describeAction(action: string): { label: string; tone: ActionTone } {
  if (action.includes('login_success')) return { label: 'Login berhasil', tone: 'good' };
  if (
    action.includes('login_failed') ||
    action.includes('login_inactive') ||
    action.includes('rate_limited')
  ) {
    return { label: 'Login gagal', tone: 'danger' };
  }
  if (action.includes('logout')) return { label: 'Logout', tone: 'neutral' };
  if (action.includes('register')) return { label: 'Registrasi pengguna', tone: 'good' };
  if (action.includes('film.create')) return { label: 'Film ditambahkan', tone: 'good' };
  if (action.includes('film.update')) return { label: 'Film diperbarui', tone: 'info' };
  if (action.includes('film.delete') || action.includes('comment.delete')) {
    return { label: 'Konten dihapus', tone: 'danger' };
  }
  if (action.includes('user.status')) return { label: 'Status pengguna diubah', tone: 'info' };

  return {
    label: action.replace(/^admin\./, '').replace(/_/g, ' ').replace(/\./g, ' '),
    tone: 'neutral'
  };
}

function StatIcon({ kind }: { kind: 'film' | 'user' | 'comment' | 'audit' }) {
  if (kind === 'film') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="M2.5 10h19M7 5l2.5 5M12.5 5l2.5 5M18 5l2.5 5" />
      </svg>
    );
  }

  if (kind === 'user') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
        <path d="M10 11a4 4 0 100-8 4 4 0 000 8zm7 8a7 7 0 00-14 0 1 1 0 001 1h12a1 1 0 001-1z" />
        <path d="M16.5 11a3.5 3.5 0 00-2.2-3.24 5.97 5.97 0 010 6.48A3.5 3.5 0 0016.5 11z" />
      </svg>
    );
  }

  if (kind === 'comment') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
        <path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H9l-5 4v-4H4a2 2 0 01-2-2V6a2 2 0 012-2z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22" aria-hidden="true">
      <path d="M12 3l7 3v5c0 4.7-3 8.4-7 10-4-1.6-7-5.3-7-10V6l7-3z" />
      <path d="M9 12.5l2 2 4-4" />
    </svg>
  );
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [films, setFilms] = useState<Film[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      const [statsData, logData, filmData] = await Promise.all([
        apiFetch<AdminStats>('/admin/stats'),
        apiFetch<AuditResponse>(`/admin/audit-logs?limit=${RECENT_LOG_LIMIT}&offset=0`),
        apiFetch<FilmResponse>(
          `/films?limit=${RECENT_FILM_LIMIT}&sort=created_at&order=desc`
        )
      ]);

      setStats(statsData);
      setLogs(logData.items);
      setFilms(filmData.items);
      setLoaded(true);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const today = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  const statValue = (value: number | undefined) =>
    loaded ? <strong className="cin-stat-value">{value ?? 0}</strong> : <span className="adm-skeleton adm-skeleton--stat" />;

  return (
    <div className="cin-dashboard adm-dashboard">
      <span className="adm-sr-only" role="status">
        {loading ? 'Memuat data dashboard' : ''}
      </span>

      <section className="cin-hero-banner cin-hero-banner--v2 adm-hero">
        <div className="cin-hero-bg-reel" aria-hidden="true" />
        <div className="cin-hero-bg-gradient" aria-hidden="true" />

        <div className="cin-hero-content">
          <span className="cin-hero-eyebrow">Panel Admin · {today}</span>
          <h1 className="cin-hero-greeting">
            Dashboard <span className="cin-hero-username">Admin</span>
          </h1>
          <p className="cin-hero-sub">
            Selamat datang, {user?.username ?? 'admin'}. Pantau katalog, pengguna, dan
            aktivitas keamanan SeriesVault dari satu layar.
          </p>
          <div className="cin-hero-actions">
            <button
              type="button"
              className="cin-btn cin-btn--primary"
              onClick={() => void loadDashboard()}
              disabled={loading}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                <path d="M10 3a7 7 0 105.92 3.25V3.5a1 1 0 112 0V8a1 1 0 01-1 1H12a1 1 0 110-2h2.42A5 5 0 1110 5c1.2 0 2.3.42 3.16 1.12A1 1 0 0014.4 4.7 6.96 6.96 0 0010 3z" />
              </svg>
              <span>{loading ? 'Memuat...' : 'Muat ulang data'}</span>
            </button>
            <Link to="/" className="cin-btn cin-btn--ghost">
              <span>Lihat situs</span>
              <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15" aria-hidden="true">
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

      {error ? (
        <div className="alert alert-error adm-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="cin-btn cin-btn--sm cin-btn--ghost"
            onClick={() => void loadDashboard()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      <section className="cin-stats-row cin-stats-row--four" aria-label="Statistik admin" aria-busy={loading}>
        <Link to="/admin/films" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--orange">
            <StatIcon kind="film" />
          </span>
          <span className="cin-stat-body">
            {statValue(stats?.films)}
            <span className="cin-stat-label">Film &amp; Serial</span>
            <span className="cin-stat-hint">Total entri katalog</span>
          </span>
        </Link>

        <Link to="/admin/users" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--blue">
            <StatIcon kind="user" />
          </span>
          <span className="cin-stat-body">
            {statValue(stats?.users)}
            <span className="cin-stat-label">Pengguna</span>
            <span className="cin-stat-hint">Akun USER terdaftar</span>
          </span>
        </Link>

        <Link to="/admin/comments" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--comment">
            <StatIcon kind="comment" />
          </span>
          <span className="cin-stat-body">
            {statValue(stats?.comments)}
            <span className="cin-stat-label">Komentar</span>
            <span className="cin-stat-hint">Tinjau dan moderasi ulasan</span>
          </span>
        </Link>

        <Link to="/admin/audit-logs" className="cin-stat-card cin-stat-card--interactive">
          <span className="cin-stat-icon cin-stat-icon--audit">
            <StatIcon kind="audit" />
          </span>
          <span className="cin-stat-body">
            {statValue(stats?.audit_logs)}
            <span className="cin-stat-label">Audit Log</span>
            <span className="cin-stat-hint">Jejak aktivitas &amp; keamanan</span>
          </span>
        </Link>
      </section>

      <section className="adm-quick-grid" aria-label="Aksi cepat">
        <Link to="/admin/films" className="cin-quick-card cin-quick-card--orange">
          <span className="cin-quick-icon">
            <StatIcon kind="film" />
          </span>
          <span className="cin-quick-text">
            <strong>Kelola katalog</strong>
            <span>Tambah, ubah, atau hapus film dan serial</span>
          </span>
          <span className="cin-quick-arrow" aria-hidden="true">→</span>
        </Link>

        <Link to="/admin/users" className="cin-quick-card cin-quick-card--blue">
          <span className="cin-quick-icon">
            <StatIcon kind="user" />
          </span>
          <span className="cin-quick-text">
            <strong>Kelola pengguna</strong>
            <span>Aktifkan atau nonaktifkan akun USER</span>
          </span>
          <span className="cin-quick-arrow" aria-hidden="true">→</span>
        </Link>

        <Link to="/admin/audit-logs" className="cin-quick-card cin-quick-card--purple">
          <span className="cin-quick-icon">
            <StatIcon kind="audit" />
          </span>
          <span className="cin-quick-text">
            <strong>Periksa audit log</strong>
            <span>Tinjau login dan aksi administrasi</span>
          </span>
          <span className="cin-quick-arrow" aria-hidden="true">→</span>
        </Link>
      </section>

      <div className="cin-dash-grid">
        <section className="cin-dash-main" aria-labelledby="admin-recent-films-title">
          <div className="cin-section-header">
            <div className="cin-section-title-wrap">
              <span className="cin-section-bar" aria-hidden="true" />
              <h2 className="cin-section-title" id="admin-recent-films-title">
                Konten terbaru
              </h2>
            </div>
            <Link to="/admin/films" className="cin-section-more">
              Kelola semua <span aria-hidden="true">→</span>
            </Link>
          </div>

          {!loaded && loading ? (
            <div className="cin-rec-grid" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="cin-rec-card adm-rec-skeleton" key={index}>
                  <span className="adm-skeleton adm-skeleton--poster" />
                  <div className="cin-rec-info">
                    <span className="adm-skeleton adm-skeleton--line" />
                    <span className="adm-skeleton adm-skeleton--line adm-skeleton--short" />
                    <span className="adm-skeleton adm-skeleton--line adm-skeleton--medium" />
                  </div>
                </div>
              ))}
            </div>
          ) : films.length > 0 ? (
            <div className="cin-rec-grid">
              {films.map((film) => (
                <article className="cin-rec-card" key={film.id}>
                  <img
                    className="cin-rec-poster"
                    src={film.poster_url || FALLBACK_POSTER}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />
                  <div className="cin-rec-info">
                    <div className="cin-rec-meta">
                      <span className="cin-pill-tag">{film.kind === 'SERIES' ? 'Serial' : 'Film'}</span>
                      {film.release_year ? <span>{film.release_year}</span> : null}
                      <span className="cin-rec-rating" aria-label={`Rating ${film.average_rating}`}>
                        <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12" aria-hidden="true">
                          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
                        </svg>
                        {film.average_rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="cin-rec-title" title={film.title}>{film.title}</h3>
                    <p className="cin-rec-genre">{film.genre || 'Tanpa genre'}</p>
                    <div className="cin-rec-actions">
                      <Link to="/admin/films" className="cin-mini-btn cin-mini-btn--ghost">
                        Kelola entri
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="cin-watchlist-empty">
              <span className="cin-empty-icon-wrap" aria-hidden="true">
                <StatIcon kind="film" />
              </span>
              <p>Belum ada film atau serial di katalog.</p>
              <Link to="/admin/films" className="cin-empty-link">Tambah entri pertama →</Link>
            </div>
          )}
        </section>

        <aside className="cin-dash-side">
          <section className="cin-side-card" aria-labelledby="admin-recent-logs-title">
            <div className="cin-side-card-head">
              <h2 className="cin-side-card-title" id="admin-recent-logs-title">
                Aktivitas terbaru
              </h2>
              <span className="cin-side-badge">{loaded ? logs.length : '—'}</span>
            </div>

            {!loaded && loading ? (
              <div className="adm-log-list" aria-hidden="true">
                {Array.from({ length: 4 }, (_, index) => (
                  <div className="adm-log-item" key={index}>
                    <span className="adm-skeleton adm-skeleton--icon" />
                    <div className="adm-log-body">
                      <span className="adm-skeleton adm-skeleton--line" />
                      <span className="adm-skeleton adm-skeleton--line adm-skeleton--medium" />
                    </div>
                  </div>
                ))}
              </div>
            ) : logs.length > 0 ? (
              <div className="adm-log-list">
                {logs.map((log) => {
                  const action = describeAction(log.action);

                  return (
                    <article className="adm-log-item" key={log.id}>
                      <span className={`adm-log-icon adm-log-tone--${action.tone}`} aria-hidden="true">
                        {action.tone === 'danger' ? '!' : action.tone === 'good' ? '✓' : '•'}
                      </span>
                      <div className="adm-log-body">
                        <div className="adm-log-top">
                          <strong>{action.label}</strong>
                          <time dateTime={log.created_at}>{formatRelativeTime(log.created_at)}</time>
                        </div>
                        <p className="adm-log-actor">
                          {log.actor ?? 'Sistem'}
                          {log.entity ? ` · ${log.entity.replace(/_/g, ' ')}` : ''}
                        </p>
                        {log.ip ? <p className="adm-log-ip">{log.ip}</p> : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="cin-side-empty">
                <p>Belum ada aktivitas yang tercatat.</p>
              </div>
            )}

            <Link to="/admin/audit-logs" className="cin-section-more">
              Lihat semua log <span aria-hidden="true">→</span>
            </Link>
          </section>

          <section className="cin-security-card" aria-labelledby="admin-system-status-title">
            <div className="cin-security-header">
              <span className="cin-security-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="20" height="20">
                  <path d="M12 3l7 3v5c0 4.7-3 8.4-7 10-4-1.6-7-5.3-7-10V6l7-3z" />
                </svg>
              </span>
              <h2 className="cin-security-title" id="admin-system-status-title">Status sistem</h2>
            </div>
            <p className="cin-security-body">
              Sesi admin dilindungi CSRF. Setiap aksi administrasi dan autentikasi tercatat
              di audit log untuk keperluan tinjauan.
            </p>
            <div className="adm-status-list">
              <div>
                <span>Autentikasi</span>
                <strong>Aktif</strong>
              </div>
              <div>
                <span>Audit log</span>
                <strong>Aktif</strong>
              </div>
              <div>
                <span>Total jejak</span>
                <strong>{stats?.audit_logs ?? 0}</strong>
              </div>
            </div>
            <div className="cin-security-status">
              <span className="cin-security-dot" aria-hidden="true" />
              Semua sistem siap digunakan
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
