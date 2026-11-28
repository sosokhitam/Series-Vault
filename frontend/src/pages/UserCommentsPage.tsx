import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import { StarIcon } from '../components/Icons';
import type { UserComment } from '../types';

type CommentResponse = {
  items: UserComment[];
  total: number;
  limit: number;
  offset: number;
};

const PAGE_SIZE = 10;

function formatDate(value: string) {
  return new Date(value).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function UserCommentsPage() {
  const [comments, setComments] = useState<UserComment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchValue, setSearchValue] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserComment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  async function loadComments() {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String((page - 1) * PAGE_SIZE)
      });

      if (query) {
        params.set('q', query);
      }

      const data = await apiFetch<CommentResponse>(`/me/comments?${params.toString()}`);
      setComments(data.items);
      setTotal(data.total);
      setLoaded(true);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat komentar');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadComments();
  }, [page, query]);

  useEffect(() => {
    if (!deleteTarget) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) {
        setDeleteTarget(null);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deleting]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const nextQuery = searchValue.trim();
    setNotice(null);
    setPage(1);

    if (nextQuery === query) {
      void loadComments();
    } else {
      setQuery(nextQuery);
    }
  }

  function toggleExpanded(id: string) {
    setExpandedIds((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    setError(null);
    setNotice(null);

    try {
      await apiFetch(`/comments/${deleteTarget.id}`, { method: 'DELETE' });
      setNotice('Komentar kamu berhasil dihapus.');
      setDeleteTarget(null);

      if (comments.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        void loadComments();
      }
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal menghapus komentar');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Aktivitas Saya</span>
          <h1 className="page-title">Komentar Saya</h1>
          <p className="page-subtitle">
            Semua review dan komentar yang pernah kamu tulis untuk film di katalog.
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => void loadComments()}
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Muat ulang'}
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
            onClick={() => void loadComments()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      <form className="adm-comments-search" onSubmit={handleSearch}>
        <input
          type="search"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Cari judul film atau isi komentar..."
          aria-label="Cari komentar saya"
        />
        <button type="submit" className="button button-primary">
          Cari
        </button>
      </form>

      {loading && !loaded ? (
        <p className="muted" role="status">
          Memuat komentar...
        </p>
      ) : loaded && comments.length === 0 ? (
        <section className="panel empty-state">
          <h2>Belum ada komentar</h2>
          <p className="muted">
            {query
              ? 'Tidak ada komentar yang cocok dengan pencarian.'
              : 'Buka katalog, pilih film, lalu tulis review pertamamu.'}
          </p>
          {!query ? (
            <Link to="/" className="button button-primary button-sm">
              Jelajahi Katalog
            </Link>
          ) : null}
        </section>
      ) : (
        <div className="adm-comment-list" aria-busy={loading}>
          {comments.map((comment) => {
            const expanded = expandedIds.has(comment.id);
            const isLong = comment.body.length > 220;

            return (
              <article className="adm-comment-card" key={comment.id}>
                <img
                  className="usr-comment-poster"
                  src={comment.poster_url || FALLBACK_POSTER}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.src = FALLBACK_POSTER;
                  }}
                />

                <div className="adm-comment-main">
                  <div className="adm-comment-head">
                    <strong>{comment.film_title}</strong>
                    <span className="usr-comment-year">
                      {comment.release_year ? comment.release_year : 'Tanpa tahun'}
                    </span>
                    {comment.score ? (
                      <span className="adm-comment-score">
                        <StarIcon width={12} height={12} />
                        {comment.score}/5
                      </span>
                    ) : null}
                    <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
                  </div>

                  <p className={`adm-comment-text ${expanded ? 'is-expanded' : ''}`}>
                    {comment.body}
                  </p>

                  {isLong ? (
                    <button
                      type="button"
                      className="adm-comment-toggle"
                      onClick={() => toggleExpanded(comment.id)}
                    >
                      {expanded ? 'Ringkas' : 'Selengkapnya'}
                    </button>
                  ) : null}

                  <div className="adm-comment-film">
                    <span className="chip">{comment.film_kind === 'SERIES' ? 'Serial' : 'Film'}</span>
                    <Link to={`/?film=${comment.film_id}`}>Buka film</Link>
                  </div>
                </div>

                <div className="adm-comment-actions">
                  <button
                    type="button"
                    className="text-button danger"
                    onClick={() => setDeleteTarget(comment)}
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {total > 0 ? (
        <div className="adm-comments-pagination">
          <span className="muted">
            Menampilkan {start}-{end} dari {total} komentar
          </span>
          <div className="adm-pagination-controls">
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
            >
              Sebelumnya
            </button>
            <span>
              Halaman {page} / {totalPages}
            </span>
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || loading}
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div
          className="adm-confirm-backdrop"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="adm-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-my-comment-title"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="eyebrow">Konfirmasi</span>
            <h2 id="delete-my-comment-title">Hapus komentar ini?</h2>
            <p>
              Komentar untuk <strong>{deleteTarget.film_title}</strong> akan dihapus permanen.
              Kamu dapat menulis review baru setelahnya.
            </p>
            <div className="adm-confirm-actions">
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Batal
              </button>
              <button
                type="button"
                className="button button-primary adm-danger-button"
                onClick={() => void handleDelete()}
                disabled={deleting}
              >
                {deleting ? 'Menghapus...' : 'Ya, hapus'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
