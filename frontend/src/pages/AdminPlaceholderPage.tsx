import { Link } from 'react-router-dom';

type Props = {
  title: string;
  description: string;
};

export function AdminPlaceholderPage({ title, description }: Props) {
  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </header>

      <section className="panel placeholder-panel">
        <span className="placeholder-badge">Dalam pengembangan</span>
        <h2>Modul ini belum aktif</h2>
        <p className="muted">
          Endpoint dan antarmuka akan ditambahkan pada iterasi CRUD berikutnya.
          Kembali ke dashboard untuk melihat progres.
        </p>
        <Link to="/admin" className="button button-primary">
          Kembali ke Dashboard
        </Link>
      </section>
    </div>
  );
}
