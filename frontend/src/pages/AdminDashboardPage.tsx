import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AdminDashboardPage() {
  const { user } = useAuth();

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

      <section className="stat-grid">
        <article className="stat-card">
          <span className="stat-label">Film &amp; Serial</span>
          <strong className="stat-value">—</strong>
          <span className="stat-hint">Menunggu modul katalog</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Pengguna</span>
          <strong className="stat-value">—</strong>
          <span className="stat-hint">Manajemen status akun</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Komentar</span>
          <strong className="stat-value">—</strong>
          <span className="stat-hint">Moderasi konten</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Audit Log</span>
          <strong className="stat-value">—</strong>
          <span className="stat-hint">Jejak aktivitas keamanan</span>
        </article>
      </section>

      <div className="panel-grid">
        <section className="panel">
          <h2 className="panel-title">Aksi cepat</h2>
          <div className="quick-grid">
            <Link to="/admin/films" className="quick-link">
              <strong>Tambah film</strong>
              <span>Buat entri katalog baru</span>
            </Link>
            <Link to="/admin/users" className="quick-link">
              <strong>Kelola pengguna</strong>
              <span>Aktifkan atau nonaktifkan akun</span>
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
            <li>CRUD katalog admin: berikutnya.</li>
            <li>Playlist, rating, komentar: setelah katalog.</li>
          </ul>
          <p className="muted">
            Angka pada kartu statistik akan aktif setelah endpoint terkait
            diimplementasikan.
          </p>
        </section>
      </div>
    </div>
  );
}
