import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  BookmarkIcon,
  ClapperboardIcon,
  ClockIcon,
  CloseIcon,
  SearchIcon,
  StarIcon,
  TvIcon
} from '../components/Icons';
import { useFilmSearch } from '../hooks/useFilmSearch';
import { WatchlistStats } from '../components/WatchlistStats';
import type { WatchlistStat } from '../components/WatchlistStats';
import { formatDate, formatDurationTotal } from '../lib/format';
import type { PlaylistSummary } from '../types';

type SortOption = 'updated' | 'items' | 'name' | 'last_added' | 'oldest';
type KindFilter = 'ALL' | 'FILM' | 'SERIES' | 'EMPTY';

function PlaylistCoverMosaic({ posters, name }: { posters: string[]; name: string }) {
  const valid = posters.filter(Boolean).slice(0, 4);

  if (valid.length === 0) {
    return (
      <div className="cin-wl-mosaic cin-wl-mosaic--empty" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
          />
        </svg>
      </div>
    );
  }

  const layoutClass =
    valid.length === 1
      ? 'cin-wl-mosaic--one'
      : valid.length === 2
        ? 'cin-wl-mosaic--two'
        : valid.length === 3
          ? 'cin-wl-mosaic--three'
          : 'cin-wl-mosaic--four';

  return (
    <div className={`cin-wl-mosaic ${layoutClass}`}>
      {valid.map((src, idx) => (
        <img
          key={`${src}-${idx}`}
          src={src}
          alt={`${name} cover ${idx + 1}`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_POSTER;
          }}
        />
      ))}
    </div>
  );
}

export function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filter & Sort
  const {
    query: search,
    setQuery: setSearch,
    results: filmResults,
    loading: filmSearchLoading,
    attempted: filmSearchAttempted,
    error: filmSearchError,
    fuzzy: filmSearchFuzzy,
    submit: submitFilmSearch,
    reset: resetSearch
  } = useFilmSearch(20);
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  // Create / Edit Modal
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingPlaylist, setEditingPlaylist] = useState<PlaylistSummary | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<PlaylistSummary | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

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

  function openCreateModal() {
    setEditingPlaylist(null);
    setName('');
    setDescription('');
    setError(null);
    setModalMode('create');
  }

  function openEditModal(playlist: PlaylistSummary) {
    setEditingPlaylist(playlist);
    setName(playlist.name);
    setDescription(playlist.description ?? '');
    setError(null);
    setModalMode('edit');
  }

  function closeModal() {
    if (busy) return;
    setModalMode(null);
    setEditingPlaylist(null);
    setName('');
    setDescription('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (modalMode === 'edit' && editingPlaylist) {
        await apiFetch(`/playlists/${editingPlaylist.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ name, description })
        });
        setNotice(`Watchlist "${name}" diperbarui.`);
      } else {
        await apiFetch('/playlists', {
          method: 'POST',
          body: JSON.stringify({ name, description })
        });
        setNotice(`Watchlist "${name}" berhasil dibuat.`);
      }
      setModalMode(null);
      setEditingPlaylist(null);
      setName('');
      setDescription('');
      await loadPlaylists();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menyimpan watchlist');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setError(null);
    setNotice(null);

    try {
      await apiFetch(`/playlists/${deleteTarget.id}`, { method: 'DELETE' });
      setNotice(`Watchlist "${deleteTarget.name}" dihapus.`);
      setDeleteTarget(null);
      await loadPlaylists();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus watchlist');
    } finally {
      setDeleteBusy(false);
    }
  }

  const filteredPlaylists = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = playlists.filter((pl) => {
      if (kindFilter === 'FILM' && (pl.film_count ?? 0) === 0) return false;
      if (kindFilter === 'SERIES' && (pl.series_count ?? 0) === 0) return false;
      if (kindFilter === 'EMPTY' && pl.item_count !== 0) return false;
      if (!q) return true;

      return (
        pl.name.toLowerCase().includes(q) ||
        (pl.description ?? '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'items') {
      list.sort((a, b) => b.item_count - a.item_count || a.name.localeCompare(b.name));
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'last_added') {
      list.sort(
        (a, b) =>
          new Date(b.last_added_at ?? 0).getTime() -
            new Date(a.last_added_at ?? 0).getTime() ||
          a.name.localeCompare(b.name)
      );
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());
    } else {
      list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    }

    return list;
  }, [playlists, search, kindFilter, sortBy]);

  const totalSavedItems = useMemo(
    () => playlists.reduce((acc, pl) => acc + pl.item_count, 0),
    [playlists]
  );

  const summaryStats = useMemo<WatchlistStat[]>(() => {
    const totalFilms = playlists.reduce((acc, pl) => acc + (pl.film_count ?? 0), 0);
    const totalSeries = playlists.reduce((acc, pl) => acc + (pl.series_count ?? 0), 0);
    const totalMinutes = playlists.reduce(
      (acc, pl) => acc + (pl.total_duration_minutes ?? 0),
      0
    );
    const latestActivity = playlists.reduce<string | null>((latest, pl) => {
      const candidate = pl.last_added_at ?? pl.updated_at;
      if (!candidate || (latest && new Date(candidate) <= new Date(latest))) return latest;
      return candidate;
    }, null);

    return [
      {
        label: 'Koleksi',
        value: String(playlists.length),
        hint: latestActivity ? `Aktivitas terakhir ${formatDate(latestActivity)}` : 'Belum ada judul',
        icon: <BookmarkIcon width={20} height={20} />,
        tone: 'orange'
      },
      {
        label: 'Judul Tersimpan',
        value: String(totalSavedItems),
        hint: 'Film & serial di semua koleksi',
        icon: <ClapperboardIcon width={20} height={20} />,
        tone: 'blue'
      },
      {
        label: 'Film / Serial',
        value: `${totalFilms} / ${totalSeries}`,
        hint: 'Rincian seluruh judul',
        icon: <TvIcon width={20} height={20} />,
        tone: 'comment'
      },
      {
        label: 'Total Durasi',
        value: formatDurationTotal(totalMinutes) ?? '—',
        hint: 'Estimasi waktu tonton',
        icon: <ClockIcon width={20} height={20} />,
        tone: 'star'
      }
    ];
  }, [playlists, totalSavedItems]);

  return (
    <div className="cin-dashboard">
      {/* ── Page Header ── */}
      <header className="cin-page-header">
        <div className="cin-page-header-text">
          <span className="cin-hero-eyebrow">Koleksi Pribadi</span>
          <h1 className="cin-page-title">Watchlist Saya</h1>
          <p className="cin-page-subtitle">
            Kumpulan film dan serial pribadimu. Hanya kamu yang dapat melihat dan mengaturnya.
          </p>
        </div>
        <div className="cin-page-header-actions">
          <button
            type="button"
            className="cin-btn cin-btn--primary"
            onClick={() => openCreateModal()}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
            <span>Buat Watchlist</span>
          </button>
        </div>
      </header>

      {notice ? (
        <div className="cin-toast-banner">
          <span>{notice}</span>
          <button type="button" className="cin-toast-close" onClick={() => setNotice(null)} aria-label="Tutup">
            <CloseIcon width={14} height={14} />
          </button>
        </div>
      ) : null}
      {error && !modalMode ? <p className="alert alert-error">{error}</p> : null}

      {/* ── Summary Stats ── */}
      {!loading && playlists.length > 0 ? (
        <WatchlistStats stats={summaryStats} label="Ringkasan semua watchlist" />
      ) : null}

      {/* ── Toolbar (when playlists exist) ── */}
      {!loading && playlists.length > 0 ? (
        <div className="cin-toolbar">
          <div className="cin-search-box">
            <SearchIcon width={15} height={15} className="cin-search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitFilmSearch();
                }
              }}
              placeholder="Cari film atau watchlist..."
              aria-label="Cari film atau watchlist"
            />
            {search ? (
              <button
                type="button"
                className="cin-search-clear"
                onClick={resetSearch}
                aria-label="Hapus pencarian"
              >
                <CloseIcon width={13} height={13} />
              </button>
            ) : null}
          </div>

          <div className="cin-toolbar-right">
            <span className="cin-toolbar-meta">
              {filteredPlaylists.length}/{playlists.length} koleksi · {totalSavedItems} judul
            </span>
            <div className="cin-segmented" role="group" aria-label="Filter jenis watchlist">
              {(
                [
                  ['ALL', 'Semua'],
                  ['FILM', 'Ada Film'],
                  ['SERIES', 'Ada Serial'],
                  ['EMPTY', 'Kosong']
                ] as [KindFilter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`cin-seg-btn ${kindFilter === value ? 'active' : ''}`}
                  onClick={() => setKindFilter(value)}
                  aria-pressed={kindFilter === value}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              className="cin-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan watchlist"
            >
              <option value="updated">Terbaru Diperbarui</option>
              <option value="last_added">Judul Terakhir Ditambahkan</option>
              <option value="items">Terbanyak Judul</option>
              <option value="name">Nama A–Z</option>
              <option value="oldest">Terlama Diperbarui</option>
            </select>
          </div>
        </div>
      ) : null}

      {/* ── Content ── */}
      {search.trim().length >= 2 ? (
        <section className="cin-film-search">
          <div className="cin-section-header">
            <div className="cin-section-title-wrap">
              <span className="cin-section-bar" aria-hidden="true" />
              <h2 className="cin-section-title">Film yang cocok</h2>
            </div>
            {filmSearchFuzzy ? <span className="cin-toolbar-meta">Mungkin maksud Anda</span> : null}
          </div>

          {filmSearchError ? (
            <p className="alert alert-error">{filmSearchError}</p>
          ) : filmSearchLoading || !filmSearchAttempted ? (
            <p className="muted">Mencari film...</p>
          ) : (filmResults ?? []).length === 0 ? (
            <p className="muted">Tidak ada film yang cocok dengan kata kunci ini.</p>
          ) : (
            <div className="cin-rec-grid">
              {(filmResults ?? []).slice(0, 6).map((film) => (
                <Link key={film.id} to={`/?film=${film.id}`} className="cin-rec-card cin-film-result">
                  <img
                    className="cin-rec-poster"
                    src={film.poster_url || FALLBACK_POSTER}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />
                  <div className="cin-rec-info">
                    <div className="cin-rec-meta">
                      <span className="cin-pill-tag">{film.kind === 'SERIES' ? 'Serial' : 'Film'}</span>
                      {film.release_year ? <span>{film.release_year}</span> : null}
                      <span className="cin-rec-rating">
                        <StarIcon width={12} height={12} />
                        {film.average_rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="cin-rec-title" title={film.title}>{film.title}</h3>
                    <p className="cin-rec-genre">{film.genre || 'Tanpa genre'}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {loading ? (
        <div className="cin-wl-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="cin-wl-card cin-poster-skeleton" style={{ minHeight: '280px' }} />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <section className="cin-wl-empty-panel">
          <div className="cin-empty-icon-wrap cin-empty-icon-wrap--lg">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="34" height="34" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
              />
            </svg>
          </div>
          <h2>Belum ada watchlist</h2>
          <p>
            Buat watchlist pertamamu untuk mengelompokkan film dan serial yang ingin ditonton.
          </p>

          <button
            type="button"
            className="cin-btn cin-btn--primary"
            onClick={() => openCreateModal()}
          >
            + Buat Watchlist Baru
          </button>

        </section>
      ) : filteredPlaylists.length === 0 ? (
        <div className="cin-watchlist-empty cin-watchlist-empty--rich">
          <h3>Tidak ada watchlist yang cocok</h3>
          <p>Coba kata kunci atau filter lain untuk menemukan watchlist-mu.</p>
          <button
            type="button"
            className="cin-btn cin-btn--ghost cin-btn--sm"
            onClick={() => {
              resetSearch();
              setKindFilter('ALL');
            }}
          >
            Reset Pencarian & Filter
          </button>
        </div>
      ) : (
        <div className="cin-wl-grid">
          {filteredPlaylists.map((playlist) => {
            const filmCount = playlist.film_count ?? 0;
            const seriesCount = playlist.series_count ?? 0;
            const breakdown =
              playlist.item_count === 0
                ? 'Kosong'
                : [
                    filmCount > 0 ? `${filmCount} Film` : null,
                    seriesCount > 0 ? `${seriesCount} Serial` : null
                  ]
                    .filter(Boolean)
                    .join(' · ') || `${playlist.item_count} judul`;
            const durationLabel = formatDurationTotal(playlist.total_duration_minutes ?? 0);

            return (
              <article key={playlist.id} className="cin-wl-card">
                <Link to={`/watchlist/${playlist.id}`} className="cin-wl-cover-link">
                  <PlaylistCoverMosaic
                    posters={playlist.preview_posters ?? []}
                    name={playlist.name}
                  />
                  {durationLabel ? (
                    <span className="cin-wl-duration-chip">⏱ {durationLabel}</span>
                  ) : null}
                  <div className="cin-wl-cover-overlay">
                    <span className="cin-wl-count-badge">{playlist.item_count} judul</span>
                    <span className="cin-wl-breakdown">{breakdown}</span>
                  </div>
                </Link>

                <div className="cin-wl-body">
                  <Link to={`/watchlist/${playlist.id}`} className="cin-wl-title-link">
                    <h3 className="cin-wl-title">{playlist.name}</h3>
                  </Link>
                  <p className="cin-wl-desc">
                    {playlist.description?.trim() ? playlist.description : 'Belum ada deskripsi untuk koleksi ini.'}
                  </p>

                  <div className="cin-wl-footer">
                    <div className="cin-wl-dates">
                      <span className="cin-wl-date">Dibuat {formatDate(playlist.created_at)}</span>
                      <span className="cin-wl-date">Diperbarui {formatDate(playlist.updated_at)}</span>
                    </div>
                    <div className="cin-wl-actions">
                      <Link to={`/watchlist/${playlist.id}`} className="cin-mini-btn cin-mini-btn--primary">
                        Buka
                      </Link>
                      <button
                        type="button"
                        className="cin-icon-btn"
                        onClick={() => openEditModal(playlist)}
                        title="Edit info watchlist"
                        aria-label={`Edit ${playlist.name}`}
                      >
                        <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="cin-icon-btn cin-icon-btn--danger"
                        onClick={() => setDeleteTarget(playlist)}
                        title="Hapus watchlist"
                        aria-label={`Hapus ${playlist.name}`}
                      >
                        <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15">
                          <path
                            fillRule="evenodd"
                            d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── Create / Edit Watchlist Modal ── */}
      {modalMode ? (
        <div className="cin-modal-backdrop" onClick={closeModal}>
          <div
            className="cin-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wl-modal-title"
          >
            <div className="cin-modal-head">
              <div>
                <span className="cin-modal-eyebrow">
                  {modalMode === 'edit' ? 'Perbarui Koleksi' : 'Koleksi Baru'}
                </span>
                <h2 id="wl-modal-title" className="cin-modal-title">
                  {modalMode === 'edit' ? 'Edit Watchlist' : 'Buat Watchlist Baru'}
                </h2>
              </div>
              <button
                type="button"
                className="cin-modal-close"
                onClick={closeModal}
                disabled={busy}
                aria-label="Tutup"
              >
                <CloseIcon />
              </button>
            </div>

            {error ? <p className="alert alert-error">{error}</p> : null}

            <form className="cin-modal-form" onSubmit={handleSubmit}>
              <label className="cin-field">
                <span>Nama Watchlist</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Tonton Akhir Pekan"
                  maxLength={100}
                  required
                  autoFocus
                />
              </label>

              <label className="cin-field">
                <span>Deskripsi (opsional)</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan tema atau suasana watchlist ini..."
                  maxLength={500}
                  rows={3}
                />
              </label>

              <div className="cin-modal-actions">
                <button type="button" className="cin-btn cin-btn--ghost" onClick={closeModal} disabled={busy}>
                  Batal
                </button>
                <button type="submit" className="cin-btn cin-btn--primary" disabled={busy}>
                  {busy
                    ? 'Menyimpan...'
                    : modalMode === 'edit'
                      ? 'Simpan Perubahan'
                      : 'Buat Watchlist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        eyebrow="Hapus Koleksi"
        title={`Hapus "${deleteTarget?.name ?? ''}"?`}
        description="Watchlist ini beserta seluruh daftar film di dalamnya akan dihapus permanen."
        confirmLabel="Ya, Hapus Watchlist"
        busy={deleteBusy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
