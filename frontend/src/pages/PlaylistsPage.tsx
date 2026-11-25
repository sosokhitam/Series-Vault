import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import type { PlaylistSummary } from '../types';

export function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadPlaylists() {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<{ items: PlaylistSummary[] }>('/playlists');
      setPlaylists(data.items);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat watchlist');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPlaylists();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      await apiFetch('/playlists', {
        method: 'POST',
        body: JSON.stringify({ name, description })
      });
      setName('');
      setDescription('');
      setShowForm(false);
      setNotice('Watchlist dibuat.');
      await loadPlaylists();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal membuat watchlist');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(playlist: PlaylistSummary) {
    if (!window.confirm(`Hapus watchlist "${playlist.name}"?`)) return;
    setError(null);
    setNotice(null);

    try {
      await apiFetch(`/playlists/${playlist.id}`, { method: 'DELETE' });
      setNotice('Watchlist dihapus.');
      await loadPlaylists();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus watchlist');
    }
  }

  function closeForm() {
    setShowForm(false);
    setName('');
    setDescription('');
  }

  return (
    <div className="dashboard">
      <header className="page-header">
        <div>
          <span className="eyebrow">Dashboard User</span>
          <h1 className="page-title">Watchlist Saya</h1>
          <p className="page-subtitle">
            Kumpulan film dan serial pribadi. Hanya Anda yang dapat melihat dan mengubahnya.
          </p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setShowForm((current) => !current)}
        >
          {showForm ? 'Tutup form' : 'Buat Watchlist'}
        </button>
      </header>

      {notice ? <p className="alert alert-success">{notice}</p> : null}
      {error ? <p className="alert alert-error">{error}</p> : null}

      {showForm ? (
        <section className="panel">
          <h2 className="panel-title">Buat watchlist baru</h2>
          <form className="admin-form" onSubmit={handleCreate}>
            <div className="form-grid">
              <label className="field">
                <span>Nama watchlist</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                />
              </label>
              <label className="field">
                <span>Deskripsi (opsional)</span>
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={500}
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="button button-primary button-sm" disabled={busy}>
                {busy ? 'Menyimpan...' : 'Simpan watchlist'}
              </button>
              <button
                type="button"
                className="button button-ghost button-sm"
                onClick={closeForm}
                disabled={busy}
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {loading ? (
        <p className="muted">Memuat watchlist...</p>
      ) : playlists.length === 0 ? (
        <section className="panel empty-state">
          <h2>Belum ada watchlist</h2>
          <p className="muted">Buat watchlist pertama, lalu tambahkan film dari halaman detail.</p>
          {!showForm ? (
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowForm(true)}
            >
              Buat Watchlist
            </button>
          ) : null}
        </section>
      ) : (
        <div className="playlist-grid">
          {playlists.map((playlist) => (
            <article key={playlist.id} className="playlist-card panel">
              <div>
                <h3>{playlist.name}</h3>
                <p className="muted">{playlist.description ?? 'Tanpa deskripsi'}</p>
              </div>
              <span className="chip">{playlist.item_count} film</span>
              <div className="playlist-card-actions">
                <Link to={`/watchlist/${playlist.id}`} className="button button-primary button-sm">
                  Buka
                </Link>
                <button
                  type="button"
                  className="text-button danger"
                  onClick={() => void handleDelete(playlist)}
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
