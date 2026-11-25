import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import type { Film } from '../types';

type Playlist = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [items, setItems] = useState<Film[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let active = true;
    setLoading(true);
    setError(null);

    apiFetch<{ playlist: Playlist; items: Film[] }>(`/playlists/${id}`)
      .then((data) => {
        if (!active) return;
        setPlaylist(data.playlist);
        setItems(data.items);
        setName(data.playlist.name);
        setDescription(data.playlist.description ?? '');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Gagal memuat watchlist');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    setBusy(true);
    setError(null);

    try {
      const data = await apiFetch<{ playlist: Playlist }>(`/playlists/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, description })
      });
      setPlaylist(data.playlist);
      setNotice('Watchlist diperbarui.');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memperbarui watchlist');
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(film: Film) {
    if (!id) return;
    setError(null);

    try {
      await apiFetch(`/playlists/${id}/items/${film.id}`, { method: 'DELETE' });
      setItems((current) => current.filter((item) => item.id !== film.id));
      setNotice(`"${film.title}" dihapus dari watchlist.`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus film');
    }
  }

  async function deletePlaylist() {
    if (!id || !playlist) return;
    if (!window.confirm(`Hapus watchlist "${playlist.name}"?`)) return;

    try {
      await apiFetch(`/playlists/${id}`, { method: 'DELETE' });
      navigate('/watchlist');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus watchlist');
    }
  }

  if (loading) {
    return <p className="muted">Memuat watchlist...</p>;
  }

  if (!playlist) {
    return (
      <section className="panel empty-state">
        <h2>Watchlist tidak ditemukan</h2>
        <p className="muted">{error ?? 'Data tidak tersedia.'}</p>
        <Link to="/watchlist" className="button button-primary">
          Kembali ke watchlist
        </Link>
      </section>
    );
  }

  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <span className="eyebrow">Watchlist</span>
          <h1 className="page-title">{playlist.name}</h1>
          <p className="page-subtitle">
            {items.length} film | {playlist.description ?? 'Tanpa deskripsi'}
          </p>
        </div>
        <Link to="/watchlist" className="button button-ghost">
          Semua watchlist
        </Link>
      </header>

      {notice ? <p className="alert alert-success">{notice}</p> : null}
      {error ? <p className="alert alert-error">{error}</p> : null}

      <section className="panel">
        <h2 className="panel-title">Ubah watchlist</h2>
        <form className="admin-form" onSubmit={handleSave}>
          <div className="form-grid">
            <label className="field">
              <span>Nama</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
            </label>
            <label className="field">
              <span>Deskripsi</span>
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="button button-primary button-sm" disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan perubahan'}
            </button>
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => void deletePlaylist()}
            >
              Hapus watchlist
            </button>
          </div>
        </form>
      </section>

      {items.length === 0 ? (
        <section className="panel empty-state">
          <h2>Watchlist masih kosong</h2>
          <p className="muted">Tambahkan film dari halaman detail film.</p>
          <Link to="/" className="button button-primary">
            Jelajahi katalog
          </Link>
        </section>
      ) : (
        <div className="playlist-grid">
          {items.map((film) => (
            <article key={film.id} className="playlist-card panel">
              <div className="playlist-poster-link">
                <img
                  src={film.poster_url || FALLBACK_POSTER}
                  alt={film.title}
                  className="playlist-poster"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.src = FALLBACK_POSTER;
                  }}
                />
              </div>
              <div>
                <h3>{film.title}</h3>
                <p className="muted">
                  {film.release_year ?? '-'} · {film.average_rating.toFixed(1)}/5
                </p>
              </div>
              <div className="playlist-card-actions">
                <button
                  type="button"
                  className="text-button danger"
                  onClick={() => void removeItem(film)}
                >
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
