import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import type { AdminStats } from '../types';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadStats() {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<AdminStats>('/admin/stats');
      setStats(data);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat statistik');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStats();
  }, []);

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">Dashboard Admin</h1>
          <p className="page-subtitle">
            Selamat datang, {user?.username}. Kelola katalog, pengguna, dan audit
            keamanan dari satu tempat.
          </p>
        </div>
        <Link to="/" className="button button-ghost">
          Lihat situs
        </Link>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="button button-ghost button-sm"
            onClick={() => void loadStats()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="muted" role="status">
          Memuat statistik...
        </p>
      ) : null}

      <section className="stat-grid" aria-busy={loading}>
        <article className="stat-card">
          <span className="stat-label">Film &amp; Serial</span>
          <strong className="stat-value">{stats ? stats.films : '—'}</strong>
          <span className="stat-hint">Total entri katalog</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Pengguna</span>
          <strong className="stat-value">{stats ? stats.users : '—'}</strong>
          <span className="stat-hint">Akun role USER</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Komentar</span>
          <strong className="stat-value">{stats ? stats.comments : '—'}</strong>
          <span className="stat-hint">Moderasi konten</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Audit Log</span>
          <strong className="stat-value">{stats ? stats.audit_logs : '—'}</strong>
          <span className="stat-hint">Jejak aktivitas keamanan</span>
        </article>
      </section>

      <div className="panel-grid">
        <section className="panel">
          <h2 className="panel-title">Aksi cepat</h2>
          <div className="quick-grid">
            <Link to="/admin/films" className="quick-link">
              <strong>Kelola film &amp; serial</strong>
              <span>Tambah, ubah, atau hapus entri katalog</span>
            </Link>
            <Link to="/admin/users" className="quick-link">
              <strong>Kelola pengguna</strong>
              <span>Aktifkan atau nonaktifkan akun USER</span>
            </Link>
            <Link to="/admin/audit-logs" className="quick-link">
              <strong>Periksa audit log</strong>
              <span>Tinjau aktivitas login dan admin</span>
            </Link>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Status pengembangan</h2>
          <ul className="check-list">
            <li>Autentikasi, sesi, dan CSRF: selesai.</li>
            <li>Skema database sesuai proposal: selesai.</li>
            <li>CRUD katalog admin: selesai.</li>
            <li>Manajemen status pengguna: selesai.</li>
            <li>Watchlist, rating, dan review: selesai.</li>
            <li>Audit log: tersedia di panel admin.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
