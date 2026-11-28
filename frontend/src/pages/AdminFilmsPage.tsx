import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFetch } from '../lib/api';
import type { Film } from '../types';

type FilmForm = {
  kind: 'FILM' | 'SERIES';
  title: string;
  synopsis: string;
  genre: string;
  release_year: string;
  duration_minutes: string;
  director: string;
  cast: string;
  poster_url: string;
  backdrop_url: string;
};

const emptyForm: FilmForm = {
  kind: 'FILM',
  title: '',
  synopsis: '',
  genre: '',
  release_year: '',
  duration_minutes: '',
  director: '',
  cast: '',
  poster_url: '',
  backdrop_url: ''
};

function toForm(film: Film): FilmForm {
  return {
    kind: film.kind,
    title: film.title,
    synopsis: film.synopsis ?? '',
    genre: film.genre ?? '',
    release_year: film.release_year === null ? '' : String(film.release_year),
    duration_minutes: film.duration_minutes === null ? '' : String(film.duration_minutes),
    director: film.director ?? '',
    cast: film.cast_members ?? '',
    poster_url: film.poster_url ?? '',
    backdrop_url: film.backdrop_url ?? ''
  };
}

export function AdminFilmsPage() {
  const [films, setFilms] = useState<Film[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FilmForm>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadFilms(search = query) {
    setLoading(true);
    setLoaded(false);
    setError(null);

    try {
      const suffix = search.trim() ? `&q=${encodeURIComponent(search.trim())}` : '';
      const data = await apiFetch<{ items: Film[]; total: number }>(
        `/films?limit=50&sort=created_at&order=desc${suffix}`
      );
      setFilms(data.items);
      setTotal(data.total);
      setLoaded(true);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat film');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFilms('');
  }, []);

  function updateField<K extends keyof FilmForm>(key: K, value: FilmForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setNotice(null);
    setError(null);
  }

  function openEdit(film: Film) {
    setEditingId(film.id);
    setForm(toForm(film));
    setShowForm(true);
    setNotice(null);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const payload = {
      kind: form.kind,
      title: form.title.trim(),
      synopsis: form.synopsis.trim(),
      genre: form.genre.trim(),
      release_year: form.release_year === '' ? null : Number(form.release_year),
      duration_minutes: form.duration_minutes === '' ? null : Number(form.duration_minutes),
      director: form.director.trim(),
      cast: form.cast.trim(),
      poster_url: form.poster_url.trim(),
      backdrop_url: form.backdrop_url.trim()
    };

    try {
      if (editingId) {
        await apiFetch(`/admin/films/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        setNotice('Film berhasil diperbarui.');
      } else {
        await apiFetch('/admin/films', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setNotice('Film berhasil ditambahkan.');
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadFilms();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menyimpan film');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(film: Film) {
    if (!window.confirm(`Hapus "${film.title}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    setError(null);
    setNotice(null);
    setDeletingId(film.id);

    try {
      await apiFetch(`/admin/films/${film.id}`, { method: 'DELETE' });
      setNotice(`"${film.title}" dihapus.`);
      await loadFilms();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus film');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">Film &amp; Serial</h1>
          <p className="page-subtitle">
            Kelola katalog: tambah, ubah, dan hapus entri. Total saat ini{' '}
            <strong>{total}</strong> judul.
          </p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate}>
          Tambah Film
        </button>
      </header>

      {notice ? (
        <p className="alert alert-success" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="button button-ghost button-sm"
            onClick={() => void loadFilms()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      <div className="admin-toolbar">
        <form
          className="search-form"
          onSubmit={(event) => {
            event.preventDefault();
            void loadFilms();
          }}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul..."
            aria-label="Cari film"
          />
          <button type="submit" className="button button-ghost button-sm">
            Cari
          </button>
          {query ? (
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => {
                setQuery('');
                void loadFilms('');
              }}
            >
              Reset
            </button>
          ) : null}
        </form>
        <button
          type="button"
          className="button button-ghost button-sm"
          onClick={() => void loadFilms()}
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </div>

      {showForm ? (
        <section className="panel">
          <h2 className="panel-title">{editingId ? 'Ubah film' : 'Tambah film baru'}</h2>
          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="field">
                <span>Jenis</span>
                <select
                  value={form.kind}
                  onChange={(event) => updateField('kind', event.target.value as 'FILM' | 'SERIES')}
                >
                  <option value="FILM">Film</option>
                  <option value="SERIES">Serial</option>
                </select>
              </label>

              <label className="field">
                <span>Judul *</span>
                <input
                  value={form.title}
                  onChange={(event) => updateField('title', event.target.value)}
                  maxLength={200}
                  required
                />
              </label>

              <label className="field">
                <span>Tahun rilis</span>
                <input
                  type="number"
                  min={1888}
                  max={2100}
                  value={form.release_year}
                  onChange={(event) => updateField('release_year', event.target.value)}
                />
              </label>

              <label className="field">
                <span>Durasi (menit)</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={form.duration_minutes}
                  onChange={(event) => updateField('duration_minutes', event.target.value)}
                />
              </label>

              <label className="field">
                <span>Genre</span>
                <input
                  value={form.genre}
                  onChange={(event) => updateField('genre', event.target.value)}
                  maxLength={100}
                />
              </label>

              <label className="field">
                <span>Sutradara</span>
                <input
                  value={form.director}
                  onChange={(event) => updateField('director', event.target.value)}
                  maxLength={150}
                />
              </label>

              <label className="field">
                <span>Pemeran (pisahkan koma)</span>
                <input
                  value={form.cast}
                  onChange={(event) => updateField('cast', event.target.value)}
                  maxLength={500}
                />
              </label>
            </div>

            <div className="form-grid">
              <label className="field">
                <span>URL Poster (https atau /images/...)</span>
                <input
                  value={form.poster_url}
                  onChange={(event) => updateField('poster_url', event.target.value)}
                  placeholder="https://... atau /images/poster.jpg"
                  maxLength={2048}
                />
              </label>

              <label className="field">
                <span>URL Backdrop (https atau /images/...)</span>
                <input
                  value={form.backdrop_url}
                  onChange={(event) => updateField('backdrop_url', event.target.value)}
                  placeholder="https://... atau /images/hero.jpg"
                  maxLength={2048}
                />
              </label>
            </div>

            <label className="field">
              <span>Sinopsis</span>
              <textarea
                value={form.synopsis}
                onChange={(event) => updateField('synopsis', event.target.value)}
                rows={4}
                maxLength={5000}
              />
            </label>

            <div className="form-actions">
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? 'Menyimpan...' : editingId ? 'Simpan perubahan' : 'Simpan film'}
              </button>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                disabled={busy}
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {loading ? (
        <p className="muted" role="status">
          Memuat katalog...
        </p>
      ) : loaded && films.length === 0 ? (
        <section className="panel empty-state">
          <h2>Belum ada film</h2>
          <p className="muted">
            {query ? 'Tidak ada hasil untuk pencarian ini.' : 'Tambahkan film pertama ke katalog.'}
          </p>
        </section>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Judul</th>
                <th>Genre</th>
                <th>Durasi</th>
                <th>Sutradara</th>
                <th>Poster</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {films.map((film) => (
                <tr key={film.id}>
                  <td data-label="Judul">
                    <div className="table-title">{film.title}</div>
                    <div className="table-sub">
                      {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                      {film.release_year ? ` · ${film.release_year}` : ''}
                    </div>
                  </td>
                  <td data-label="Genre">{film.genre ?? '—'}</td>
                  <td data-label="Durasi">{film.duration_minutes ? `${film.duration_minutes} mnt` : '—'}</td>
                  <td data-label="Sutradara">{film.director ?? '—'}</td>
                  <td data-label="Poster">
                    {film.poster_url ? (
                      <a
                        href={film.poster_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-link"
                      >
                        Lihat
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td data-label="Aksi">
                    <div className="actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => openEdit(film)}
                        disabled={deletingId === film.id}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-button danger"
                        onClick={() => void handleDelete(film)}
                        disabled={deletingId === film.id}
                      >
                        {deletingId === film.id ? 'Menghapus...' : 'Hapus'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
