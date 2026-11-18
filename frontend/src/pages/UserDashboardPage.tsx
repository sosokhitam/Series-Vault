import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function UserDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <span className="eyebrow">Dashboard User</span>
          <h1 className="page-title">Halo, {user?.username}</h1>
          <p className="page-subtitle">
            Ringkasan aktivitas tontonan dan keamanan akun Anda.
          </p>
        </div>
        <Link to="/" className="button button-ghost">
          Jelajahi katalog
        </Link>
      </header>

      <section className="stat-grid">
        <article className="stat-card">
          <span className="stat-label">Playlist</span>
          <strong className="stat-value">0</strong>
          <span className="stat-hint">Modul playlist segera tersedia</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Rating diberikan</span>
          <strong className="stat-value">0</strong>
          <span className="stat-hint">Skala 1-5 per film</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Komentar</span>
          <strong className="stat-value">0</strong>
          <span className="stat-hint">Ulasan publik pada halaman film</span>
        </article>
      </section>

      <div className="panel-grid">
        <section className="panel">
          <h2 className="panel-title">Aktivitas terbaru</h2>
          <p className="muted">
            Belum ada aktivitas. Setelah modul playlist dan rating aktif, aktivitas
            Anda akan tampil di sini.
          </p>
          <div className="skeleton-list">
            <span />
            <span />
            <span />
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Keamanan akun</h2>
          <ul className="check-list">
            <li>Sesi disimpan di server dengan cookie HttpOnly.</li>
            <li>Password di-hash bcrypt cost 12.</li>
            <li>Setiap perubahan data wajib CSRF token.</li>
            <li>Sesi otomatis berakhir setelah 30 menit tidak aktif.</li>
          </ul>
          <p className="muted">
            Untuk mengganti password, fitur akan disediakan pada iterasi berikutnya.
          </p>
        </section>
      </div>
    </div>
  );
}
