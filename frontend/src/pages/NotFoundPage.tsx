import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="auth-page">
      <div className="auth-card not-found">
        <span className="eyebrow">404</span>
        <h1>Halaman tidak ditemukan</h1>
        <p className="auth-subtitle">
          Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.
        </p>
        <Link to="/" className="button button-primary">
          Kembali ke Home
        </Link>
      </div>
    </section>
  );
}
