import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const features = [
  {
    code: '01',
    title: 'Katalog film & serial',
    description:
      'Jelajahi katalog publik berisi judul, sinopsis, genre, tahun rilis, dan poster.'
  },
  {
    code: '02',
    title: 'Playlist pribadi',
    description:
      'Simpan tontonan ke playlist milik sendiri. Data hanya dapat diakses oleh pemiliknya.'
  },
  {
    code: '03',
    title: 'Rating & komentar',
    description:
      'Beri penilaian 1-5 dan tulis ulasan. Setiap user dibatasi satu rating per judul.'
  },
  {
    code: '04',
    title: 'Kontrol keamanan',
    description:
      'Sesi HttpOnly, CSRF token, rate limit login, dan audit log untuk setiap aktivitas penting.'
  }
];

export function HomePage() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'ADMIN' ? '/admin' : '/dashboard';

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">Katalog mini film &amp; serial</span>
          <h1>Semua tontonan favoritmu, rapi di satu tempat.</h1>
          <p className="hero-text">
            SeriesVault membantu kamu menyimpan daftar tontonan, memberi rating, dan
            menulis catatan pribadi. Dibangun dengan autentikasi yang aman dan
            pemisahan hak akses Admin dan User.
          </p>
          <div className="hero-actions">
            {user ? (
              <Link to={dashboardPath} className="button button-primary">
                Buka Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="button button-primary">
                  Registrasi
                </Link>
                <Link to="/login" className="button button-ghost">
                  Masuk
                </Link>
              </>
            )}
          </div>
          <ul className="hero-points">
            <li>Autentikasi mandiri</li>
            <li>Sesi 30 menit</li>
            <li>CSRF terlindungi</li>
          </ul>
        </div>

        <aside className="hero-panel">
          <div className="hero-panel-header">
            <span className="dot" />
            <span>Ringkasan sistem</span>
          </div>
          <div className="hero-panel-row">
            <span>Role</span>
            <strong>Admin &amp; User</strong>
          </div>
          <div className="hero-panel-row">
            <span>Penyimpanan</span>
            <strong>PostgreSQL</strong>
          </div>
          <div className="hero-panel-row">
            <span>Hash password</span>
            <strong>bcrypt cost 12</strong>
          </div>
          <div className="hero-panel-row">
            <span>Proteksi</span>
            <strong>CSRF + RBAC</strong>
          </div>
          <div className="hero-panel-note">
            {user
              ? `Masuk sebagai ${user.username} (${user.role === 'ADMIN' ? 'Administrator' : 'User'}).`
              : 'Login untuk mengakses playlist dan dashboard pribadi.'}
          </div>
        </aside>
      </section>

      <section className="feature-grid">
        {features.map((feature) => (
          <article key={feature.code} className="feature-card">
            <span className="feature-code">{feature.code}</span>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
