import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useFilmSearch } from '../hooks/useFilmSearch';
import { formatDate, formatDurationTotal } from '../lib/format';
import { FALLBACK_BACKDROP, FALLBACK_POSTER, cssUrl } from '../lib/media';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  BookmarkIcon,
  ClapperboardIcon,
  CloseIcon,
  ClockIcon,
  SearchIcon,
  StarIcon,
  TvIcon
} from '../components/Icons';
import { WatchlistStats } from '../components/WatchlistStats';
import type { WatchlistStat } from '../components/WatchlistStats';
import type { Film, WatchlistItem } from '../types';

type Playlist = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

type KindFilter = 'ALL' | 'FILM' | 'SERIES';
type SortOption = 'added' | 'rating' | 'year' | 'title';
type ViewMode = 'grid' | 'list';

export function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filter / Sort / View
  const {
    query: search,
    setQuery: setSearch,
    results: searchResults,
    loading: searchLoading,
    error: searchError,
    fuzzy: searchFuzzy,
    submit: submitSearch,
    reset: resetSearch
  } = useFilmSearch(50);
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL');
  const [genreFilter, setGenreFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('added');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Add Film Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [catalog, setCatalog] = useState<Film[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogKind, setCatalogKind] = useState<KindFilter>('ALL');
  const [addingId, setAddingId] = useState<string | null>(null);
  const catalogRequestRef = useRef(0);

  // Delete Confirm Modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function loadDetail() {
    if (!id) return;
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<{ playlist: Playlist; items: WatchlistItem[] }>(`/playlists/${id}`);
      setPlaylist(data.playlist);
      setItems(data.items);
      setEditName(data.playlist.name);
      setEditDesc(data.playlist.description ?? '');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat watchlist');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
  }, [id]);

  function openAddModal() {
    catalogRequestRef.current += 1;
    setShowAddModal(true);
    setCatalogSearch('');
    setCatalogKind('ALL');
  }

  useEffect(() => {
    if (!showAddModal) return;

    const query = catalogSearch.trim();
    const requestId = ++catalogRequestRef.current;
    const timer = window.setTimeout(() => {
      setCatalogLoading(true);
      const params = new URLSearchParams({ limit: '50', sort: 'title', order: 'asc' });
      if (query) params.set('q', query);

      apiFetch<{ items: Film[] }>(`/films?${params.toString()}`)
        .then((data) => {
          if (requestId === catalogRequestRef.current) setCatalog(data.items);
        })
        .catch(() => {
          if (requestId === catalogRequestRef.current) setCatalog([]);
        })
        .finally(() => {
          if (requestId === catalogRequestRef.current) setCatalogLoading(false);
        });
    }, query ? 300 : 0);

    return () => window.clearTimeout(timer);
  }, [showAddModal, catalogSearch]);

  async function handleSaveInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    setEditBusy(true);
    setEditError(null);

    try {
      const data = await apiFetch<{ playlist: Playlist }>(`/playlists/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: editName, description: editDesc })
      });
      setPlaylist(data.playlist);
      setShowEditModal(false);
      setNotice('Info watchlist diperbarui.');
    } catch (reason: unknown) {
      setEditError(reason instanceof Error ? reason.message : 'Gagal memperbarui watchlist');
    } finally {
      setEditBusy(false);
    }
  }

  async function handleAddFilm(film: Film) {
    if (!id) return;
    setAddingId(film.id);
    setError(null);

    try {
      const result = await apiFetch<{ added: boolean }>(`/playlists/${id}/items`, {
        method: 'POST',
        body: JSON.stringify({ film_id: film.id })
      });
      if (result.added) {
        const addedItem: WatchlistItem = { ...film, added_at: new Date().toISOString() };
        setItems((current) => [addedItem, ...current.filter((item) => item.id !== film.id)]);
        setNotice(`"${film.title}" ditambahkan ke watchlist.`);
      }
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menambahkan film');
    } finally {
      setAddingId(null);
    }
  }

  async function removeItem(film: WatchlistItem) {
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

  async function confirmDeletePlaylist() {
    if (!id || !playlist) return;
    setDeleteBusy(true);

    try {
      await apiFetch(`/playlists/${id}`, { method: 'DELETE' });
      navigate('/watchlist');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus watchlist');
      setShowDeleteConfirm(false);
    } finally {
      setDeleteBusy(false);
    }
  }

  const existingIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);
  const itemsById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items]
  );

  const statsSummary = useMemo(() => {
    const filmsCount = items.filter((i) => i.kind === 'FILM').length;
    const seriesCount = items.filter((i) => i.kind === 'SERIES').length;
    const totalMinutes = items.reduce((acc, i) => acc + (i.duration_minutes ?? 0), 0);
    return { filmsCount, seriesCount, totalMinutes };
  }, [items]);

  const genreOptions = useMemo(
    () =>
      Array.from(
        new Set(
          items.flatMap((item) =>
            (item.genre ?? '')
              .split(',')
              .map((genre) => genre.trim())
              .filter(Boolean)
          )
        )
      ).sort((a, b) => a.localeCompare(b)),
    [items]
  );

  const yearOptions = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((item) => item.release_year)
            .filter((year): year is number => year !== null && year !== undefined)
        )
      ).sort((a, b) => b - a),
    [items]
  );

  const searchActive = search.trim().length >= 2;

  const filteredItems = useMemo(() => {
    const source: WatchlistItem[] = searchActive
      ? searchResults
        ? searchResults.flatMap((film) => {
            const item = itemsById.get(film.id);
            return item ? [item] : [];
          })
        : items
      : items;

    let list = source.filter((film) => {
      if (searchActive && !existingIds.has(film.id)) return false;
      if (kindFilter !== 'ALL' && film.kind !== kindFilter) return false;
      if (
        genreFilter &&
        !(film.genre ?? '')
          .split(',')
          .some((genre) => genre.trim() === genreFilter)
      ) {
        return false;
      }
      if (yearFilter && String(film.release_year ?? '') !== yearFilter) return false;
      return true;
    });

    if (sortBy === 'rating') {
      list = [...list].sort((a, b) => b.average_rating - a.average_rating);
    } else if (sortBy === 'year') {
      list = [...list].sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
    } else if (sortBy === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [items, itemsById, existingIds, searchActive, searchResults, kindFilter, genreFilter, yearFilter, sortBy]);

  const filteredCatalog = useMemo(
    () =>
      catalog.filter((film) => catalogKind === 'ALL' || film.kind === catalogKind),
    [catalog, catalogKind]
  );

  if (loading) {
    return (
      <div className="cin-dashboard">
        <div className="cin-wld-hero cin-poster-skeleton" style={{ minHeight: '190px' }} />
        <div className="cin-wld-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="cin-wld-card cin-poster-skeleton" style={{ minHeight: '280px' }} />
          ))}
        </div>
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="cin-dashboard">
        <section className="cin-wl-empty-panel">
          <h2>Watchlist tidak ditemukan</h2>
          <p>{error ?? 'Data watchlist tidak tersedia atau sudah dihapus.'}</p>
          <Link to="/watchlist" className="cin-btn cin-btn--primary">
            Kembali ke Watchlist
          </Link>
        </section>
      </div>
    );
  }

  const heroImage = items[0]?.backdrop_url || items[0]?.poster_url || FALLBACK_BACKDROP;
  const durationLabel = formatDurationTotal(statsSummary.totalMinutes);

  const detailStats: WatchlistStat[] = [
    {
      label: 'Judul',
      value: String(items.length),
      hint: `Dibuat ${formatDate(playlist.created_at)}`,
      icon: <BookmarkIcon width={20} height={20} />,
      tone: 'orange'
    },
    {
      label: 'Film',
      value: String(statsSummary.filmsCount),
      hint: 'Judul berformat film',
      icon: <ClapperboardIcon width={20} height={20} />,
      tone: 'blue'
    },
    {
      label: 'Serial',
      value: String(statsSummary.seriesCount),
      hint: 'Judul berformat serial',
      icon: <TvIcon width={20} height={20} />,
      tone: 'comment'
    },
    {
      label: 'Total Durasi',
      value: durationLabel ?? '—',
      hint: 'Estimasi waktu tonton',
      icon: <ClockIcon width={20} height={20} />,
      tone: 'star'
    }
  ];

  return (
    <div className="cin-dashboard">
      {/* ── Cinematic Detail Hero ── */}
      <section className="cin-wld-hero">
        <div
          className="cin-wld-hero-bg"
          style={{ backgroundImage: cssUrl(heroImage) }}
          aria-hidden="true"
        />
        <div className="cin-wld-hero-scrim" aria-hidden="true" />

        <div className="cin-wld-hero-inner">
          <Link to="/watchlist" className="cin-back-link">
            <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
            <span>Semua Watchlist</span>
          </Link>

          <div className="cin-wld-hero-row">
            <div className="cin-wld-hero-info">
              <h1 className="cin-wld-title">{playlist.name}</h1>
              <p className="cin-wld-desc">
                {playlist.description?.trim() ? playlist.description : 'Koleksi film dan serial pilihan pribadimu.'}
              </p>

              <div className="cin-wld-meta-pills">
                <span className="cin-meta-pill cin-meta-pill--accent">{items.length} Judul</span>
                {statsSummary.filmsCount > 0 ? (
                  <span className="cin-meta-pill">{statsSummary.filmsCount} Film</span>
                ) : null}
                {statsSummary.seriesCount > 0 ? (
                  <span className="cin-meta-pill">{statsSummary.seriesCount} Serial</span>
                ) : null}
                {durationLabel ? (
                  <span className="cin-meta-pill">⏱ {durationLabel}</span>
                ) : null}
              </div>
            </div>

            <div className="cin-wld-hero-actions">
              <button
                type="button"
                className="cin-btn cin-btn--primary"
                onClick={() => void openAddModal()}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Tambah Film</span>
              </button>
              <button
                type="button"
                className="cin-btn cin-btn--glass"
                onClick={() => {
                  setEditName(playlist.name);
                  setEditDesc(playlist.description ?? '');
                  setEditError(null);
                  setShowEditModal(true);
                }}
              >
                Edit Info
              </button>
              <button
                type="button"
                className="cin-btn cin-btn--danger-ghost"
                onClick={() => setShowDeleteConfirm(true)}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      </section>

      {notice ? (
        <div className="cin-toast-banner">
          <span>{notice}</span>
          <button type="button" className="cin-toast-close" onClick={() => setNotice(null)} aria-label="Tutup">
            <CloseIcon width={14} height={14} />
          </button>
        </div>
      ) : null}
      {error ? <p className="alert alert-error">{error}</p> : null}

      {/* ── Collection Stats ── */}
      <WatchlistStats stats={detailStats} label="Ringkasan koleksi ini" />
      <p className="cin-wl-stats-note">
        Dibuat {formatDate(playlist.created_at)} · Terakhir diperbarui{' '}
        {formatDate(playlist.updated_at)}
      </p>

      {/* ── Filter & View Toolbar ── */}
      {items.length > 0 ? (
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
                  submitSearch();
                }
              }}
              placeholder="Cari judul atau genre di watchlist ini..."
              aria-label="Cari film di watchlist"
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
            <div className="cin-segmented" role="group" aria-label="Filter tipe">
              {(['ALL', 'FILM', 'SERIES'] as KindFilter[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`cin-seg-btn ${kindFilter === k ? 'active' : ''}`}
                  onClick={() => setKindFilter(k)}
                >
                  {k === 'ALL' ? 'Semua' : k === 'FILM' ? 'Film' : 'Serial'}
                </button>
              ))}
            </div>

            <select
              className="cin-select"
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              aria-label="Filter genre"
            >
              <option value="">Semua Genre</option>
              {genreOptions.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>

            <select
              className="cin-select"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter tahun"
            >
              <option value="">Semua Tahun</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            <select
              className="cin-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan film"
            >
              <option value="added">Terbaru Ditambahkan</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="year">Tahun Terbaru</option>
              <option value="title">Judul A–Z</option>
            </select>

            <div className="cin-segmented" role="group" aria-label="Mode tampilan">
              <button
                type="button"
                className={`cin-seg-btn cin-seg-btn--icon ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Tampilan Grid"
                aria-label="Tampilan Grid"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                type="button"
                className={`cin-seg-btn cin-seg-btn--icon ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                title="Tampilan Daftar"
                aria-label="Tampilan Daftar"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="15" height="15">
                  <path
                    fillRule="evenodd"
                    d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Items Area ── */}
      {searchError ? <p className="alert alert-error">{searchError}</p> : null}
      {searchActive && searchLoading ? <p className="muted">Mencari...</p> : null}
      {searchFuzzy && filteredItems.length > 0 ? (
        <p className="muted">Mungkin maksud Anda.</p>
      ) : null}

      {items.length === 0 ? (
        <section className="cin-wl-empty-panel">
          <div className="cin-empty-icon-wrap cin-empty-icon-wrap--lg">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="32" height="32" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </div>
          <h2>Watchlist masih kosong</h2>
          <p>Tambahkan film atau serial langsung dari katalog sekarang juga.</p>
          <div className="cin-empty-actions">
            <button type="button" className="cin-btn cin-btn--primary" onClick={() => void openAddModal()}>
              + Tambah Film Sekarang
            </button>
            <Link to="/" className="cin-btn cin-btn--ghost">
              Jelajahi Katalog
            </Link>
          </div>
        </section>
      ) : filteredItems.length === 0 ? (
        <div className="cin-watchlist-empty cin-watchlist-empty--rich">
          <h3>Tidak ada judul yang sesuai filter</h3>
          <p>Coba ubah kata kunci pencarian atau filter tipe.</p>
          <button
            type="button"
            className="cin-btn cin-btn--ghost cin-btn--sm"
            onClick={() => {
              resetSearch();
              setKindFilter('ALL');
              setGenreFilter('');
              setYearFilter('');
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="cin-wld-grid">
          {filteredItems.map((film) => (
            <article key={film.id} className="cin-wld-card">
              <div className="cin-wld-poster-wrap">
                <img
                  src={film.poster_url || FALLBACK_POSTER}
                  alt={film.title}
                  className="cin-wld-poster"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_POSTER;
                  }}
                />
                <span className="cin-poster-badge-kind">
                  {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                </span>
                <span className="cin-poster-badge-rating">
                  <StarIcon width={11} height={11} />
                  {film.average_rating.toFixed(1)}
                  {film.rating_count > 0 ? (
                    <span className="cin-wld-rating-count"> ({film.rating_count})</span>
                  ) : null}
                </span>
              </div>

              <div className="cin-wld-card-body">
                <h3 className="cin-wld-card-title">{film.title}</h3>
                <p className="cin-wld-card-meta">
                  {film.release_year ?? '—'}
                  {film.duration_minutes ? ` · ${film.duration_minutes} mnt` : ''}
                </p>
                {film.genre ? <p className="cin-wld-card-genre">{film.genre}</p> : null}
                <p className="cin-wld-added">Ditambahkan {formatDate(film.added_at)}</p>

                <div className="cin-wld-card-actions">
                  <Link
                    to={`/?film=${film.id}`}
                    className="cin-mini-btn cin-mini-btn--ghost"
                  >
                    Lihat Detail
                  </Link>
                  <button
                    type="button"
                    className="cin-icon-btn cin-icon-btn--danger"
                    onClick={() => void removeItem(film)}
                    title="Hapus dari watchlist"
                    aria-label={`Hapus ${film.title}`}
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
            </article>
          ))}
        </div>
      ) : (
        <div className="cin-wld-list">
          {filteredItems.map((film) => (
            <article key={film.id} className="cin-wld-list-row">
              <img
                src={film.poster_url || FALLBACK_POSTER}
                alt={film.title}
                className="cin-wld-list-thumb"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_POSTER;
                }}
              />
              <div className="cin-wld-list-info">
                <div className="cin-rec-meta">
                  <span className="cin-pill-tag">{film.kind === 'SERIES' ? 'Serial' : 'Film'}</span>
                  {film.release_year ? <span>{film.release_year}</span> : null}
                  {film.duration_minutes ? <span>{film.duration_minutes} mnt</span> : null}
                  <span className="cin-rec-rating">
                    <StarIcon width={12} height={12} />
                    {film.average_rating.toFixed(1)}
                    {film.rating_count > 0 ? (
                      <span className="cin-wld-rating-count"> ({film.rating_count})</span>
                    ) : null}
                  </span>
                </div>
                <h3 className="cin-wld-list-title">{film.title}</h3>
                {film.genre ? <p className="cin-rec-genre">{film.genre}</p> : null}
                <p className="cin-wld-added">Ditambahkan {formatDate(film.added_at)}</p>
              </div>
              <div className="cin-wld-list-actions">
                <Link
                  to={`/?film=${film.id}`}
                  className="cin-mini-btn cin-mini-btn--ghost"
                >
                  Detail
                </Link>
                <button
                  type="button"
                  className="cin-mini-btn cin-mini-btn--danger"
                  onClick={() => void removeItem(film)}
                >
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ── Edit Info Modal ── */}
      {showEditModal ? (
        <div className="cin-modal-backdrop" onClick={() => !editBusy && setShowEditModal(false)}>
          <div
            className="cin-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-wl-title"
          >
            <div className="cin-modal-head">
              <div>
                <span className="cin-modal-eyebrow">Pengaturan Koleksi</span>
                <h2 id="edit-wl-title" className="cin-modal-title">Edit Watchlist</h2>
              </div>
              <button
                type="button"
                className="cin-modal-close"
                onClick={() => setShowEditModal(false)}
                disabled={editBusy}
                aria-label="Tutup"
              >
                <CloseIcon />
              </button>
            </div>

            {editError ? <p className="alert alert-error">{editError}</p> : null}

            <form className="cin-modal-form" onSubmit={handleSaveInfo}>
              <label className="cin-field">
                <span>Nama Watchlist</span>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={100}
                  required
                  autoFocus
                />
              </label>

              <label className="cin-field">
                <span>Deskripsi</span>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  maxLength={500}
                  rows={3}
                />
              </label>

              <div className="cin-modal-actions">
                <button
                  type="button"
                  className="cin-btn cin-btn--ghost"
                  onClick={() => setShowEditModal(false)}
                  disabled={editBusy}
                >
                  Batal
                </button>
                <button type="submit" className="cin-btn cin-btn--primary" disabled={editBusy}>
                  {editBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* ── Add Film Modal ── */}
      {showAddModal ? (
        <div className="cin-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div
            className="cin-modal cin-modal--wide"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-film-title"
          >
            <div className="cin-modal-head">
              <div>
                <span className="cin-modal-eyebrow">Katalog SeriesVault</span>
                <h2 id="add-film-title" className="cin-modal-title">
                  Tambah Film ke “{playlist.name}”
                </h2>
              </div>
              <button
                type="button"
                className="cin-modal-close"
                onClick={() => setShowAddModal(false)}
                aria-label="Tutup"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="cin-modal-search-row">
              <div className="cin-search-box">
                <SearchIcon width={15} height={15} className="cin-search-icon" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Cari judul film atau genre..."
                  autoFocus
                />
              </div>
              <div className="cin-segmented">
                {(['ALL', 'FILM', 'SERIES'] as KindFilter[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`cin-seg-btn ${catalogKind === k ? 'active' : ''}`}
                    onClick={() => setCatalogKind(k)}
                  >
                    {k === 'ALL' ? 'Semua' : k === 'FILM' ? 'Film' : 'Serial'}
                  </button>
                ))}
              </div>
            </div>

            <div className="cin-picker-list">
              {catalogLoading ? (
                <p className="muted" style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  Memuat katalog...
                </p>
              ) : filteredCatalog.length === 0 ? (
                <p className="muted" style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  Tidak ada film yang cocok.
                </p>
              ) : (
                filteredCatalog.map((film) => {
                  const alreadyIn = existingIds.has(film.id);
                  const isAdding = addingId === film.id;
                  return (
                    <div key={film.id} className="cin-picker-row">
                      <img
                        src={film.poster_url || FALLBACK_POSTER}
                        alt={film.title}
                        className="cin-picker-thumb"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_POSTER;
                        }}
                      />
                      <div className="cin-picker-info">
                        <strong>{film.title}</strong>
                        <span>
                          {film.kind === 'SERIES' ? 'Serial' : 'Film'}
                          {film.release_year ? ` · ${film.release_year}` : ''}
                          {film.genre ? ` · ${film.genre}` : ''}
                        </span>
                      </div>
                      {alreadyIn ? (
                        <span className="cin-picker-added">✓ Tersimpan</span>
                      ) : (
                        <button
                          type="button"
                          className="cin-mini-btn cin-mini-btn--primary"
                          onClick={() => void handleAddFilm(film)}
                          disabled={isAdding}
                        >
                          {isAdding ? '...' : '+ Tambah'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={showDeleteConfirm}
        eyebrow="Hapus Koleksi"
        title={`Hapus "${playlist.name}"?`}
        description="Watchlist ini beserta seluruh daftar film di dalamnya akan dihapus permanen."
        confirmLabel="Ya, Hapus Watchlist"
        busy={deleteBusy}
        onConfirm={() => void confirmDeletePlaylist()}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
