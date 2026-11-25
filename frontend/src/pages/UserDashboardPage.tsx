import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import type { UserStats } from '../types';

export function UserDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<UserStats>('/me/stats')
      .then(setStats)
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Gagal memuat statistik');
      });
  }, []);

  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <span className="eyebrow">Dashboard User</span>
          <h1 className="page-title">Halo, {user?.username}</h1>
          <p className="page-subtitle">
            Ringkasan playlist, rating, dan komentar yang Anda buat.
          </p>
        </div>
        <Link to="/" className="button button-ghost">
          Jelajahi katalog
        </Link>
      </header>

      {error ? <p className="alert alert-error">{error}</p> : null}

      <section className="stat-grid">
        <article className="stat-card">
          <span className="stat-label">Watchlist</span>
          <strong className="stat-value">{stats ? stats.playlists : '—'}</strong>
          <span className="stat-hint">Daftar tontonan pribadi</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Rating diberikan</span>
          <strong className="stat-value">{stats ? stats.ratings : '—'}</strong>
          <span className="stat-hint">Skala 1–5 per film</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Komentar</span>
          <strong className="stat-value">{stats ? stats.comments : '—'}</strong>
          <span className="stat-hint">Ulasan publik Anda</span>
        </article>
      </section>

      <div className="panel-grid">
        <section className="panel">
          <h2 className="panel-title">Mulai dari sini</h2>
          <div className="quick-grid">
            <Link to="/watchlist" className="quick-link">
              <strong>Kelola watchlist</strong>
              <span>Buat, ubah, dan atur daftar film pribadi</span>
            </Link>
            <Link to="/" className="quick-link">
              <strong>Jelajahi katalog</strong>
              <span>Cari film, beri rating, dan tulis komentar</span>
            </Link>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Keamanan akun</h2>
          <ul className="check-list">
            <li>Sesi disimpan di server dengan cookie HttpOnly.</li>
            <li>Password di-hash bcrypt cost 12.</li>
            <li>Setiap perubahan data wajib CSRF token.</li>
            <li>Sesi otomatis berakhir setelah 30 menit tidak aktif.</li>
            <li>Playlist hanya dapat diakses pemiliknya.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
