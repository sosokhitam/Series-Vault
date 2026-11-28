import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFetch } from '../lib/api';
import type { AuditLog } from '../types';

type AuditResponse = {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
  actions: string[];
};

type Filters = {
  action: string;
  actor: string;
  from: string;
  to: string;
};

type ActionTone = 'good' | 'danger' | 'info' | 'neutral';

type ActionInfo = {
  label: string;
  tone: ActionTone;
};

const INITIAL_FILTERS: Filters = { action: '', actor: '', from: '', to: '' };

const METADATA_LABELS: Record<string, string> = {
  title: 'Judul',
  kind: 'Jenis',
  username: 'Username',
  is_active: 'Status',
  film_id: 'Film ID',
  fields: 'Field',
  action: 'Aksi'
};

const ENTITY_LABELS: Record<string, string> = {
  films: 'Film',
  users: 'Pengguna',
  comments: 'Komentar',
  playlists: 'Watchlist'
};

function describeAction(action: string): ActionInfo {
  if (action === 'auth.login_success') return { label: 'Login berhasil', tone: 'good' };
  if (action === 'auth.login_failed') return { label: 'Login gagal', tone: 'danger' };
  if (action === 'auth.login_inactive_account') {
    return { label: 'Login akun nonaktif', tone: 'danger' };
  }
  if (action === 'auth.login_rate_limited') {
    return { label: 'Login dibatasi', tone: 'danger' };
  }
  if (action === 'auth.register_rate_limited') {
    return { label: 'Registrasi dibatasi', tone: 'danger' };
  }
  if (action === 'auth.register') return { label: 'Registrasi pengguna', tone: 'good' };
  if (action === 'auth.logout') return { label: 'Logout', tone: 'neutral' };
  if (action === 'admin.film.create') return { label: 'Film ditambahkan', tone: 'good' };
  if (action === 'admin.film.update') return { label: 'Film diperbarui', tone: 'info' };
  if (action === 'admin.film.delete') return { label: 'Film dihapus', tone: 'danger' };
  if (action === 'admin.comment.delete') return { label: 'Komentar dihapus', tone: 'danger' };
  if (action === 'admin.user.status') {
    return { label: 'Status pengguna diubah', tone: 'info' };
  }

  return {
    label: action.replace(/^admin\./, '').replace(/_/g, ' ').replace(/\./g, ' '),
    tone: 'neutral'
  };
}

function formatMetadataValue(key: string, value: unknown) {
  if (key === 'kind') {
    return value === 'SERIES' ? 'Serial' : value === 'FILM' ? 'Film' : String(value);
  }

  if (key === 'is_active' && typeof value === 'boolean') {
    return value ? 'Aktif' : 'Nonaktif';
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(', ');
  }

  if (value === null || value === undefined) {
    return '-';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

function metadataEntries(metadata: Record<string, unknown> | null | undefined) {
  if (!metadata || typeof metadata !== 'object') return [];

  return Object.entries(metadata).map(([key, value]) => ({
    key,
    label: METADATA_LABELS[key] ?? key.replace(/_/g, ' '),
    value: formatMetadataValue(key, value)
  }));
}

function toDateBoundary(value: string, endOfDay: boolean) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}

function entityLabel(entity: string | null) {
  if (!entity) return null;
  return ENTITY_LABELS[entity] ?? entity.replace(/_/g, ' ');
}

function ToneIcon({ tone }: { tone: ActionTone }) {
  if (tone === 'good') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16" aria-hidden="true">
        <path d="M4 10.5l3.5 3.5L16 5.5" />
      </svg>
    );
  }

  if (tone === 'danger') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16" aria-hidden="true">
        <path d="M10 4v7" />
        <circle cx="10" cy="15" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (tone === 'info') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16" aria-hidden="true">
        <path d="M10 9v6" />
        <circle cx="10" cy="5.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16" aria-hidden="true">
      <circle cx="10" cy="10" r="5" />
    </svg>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(25);
  const [offset, setOffset] = useState(0);
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  const [applied, setApplied] = useState<Filters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchLogs(nextOffset: number, nextFilters: Filters, nextLimit: number) {
    setLoading(true);
    setLoaded(false);
    setError(null);

    try {
      const query = new URLSearchParams();
      query.set('limit', String(nextLimit));
      query.set('offset', String(nextOffset));

      if (nextFilters.action) query.set('action', nextFilters.action);
      if (nextFilters.actor) query.set('actor', nextFilters.actor.trim());

      const from = toDateBoundary(nextFilters.from, false);
      const to = toDateBoundary(nextFilters.to, true);
      if (from) query.set('from', from);
      if (to) query.set('to', to);

      const data = await apiFetch<AuditResponse>(`/admin/audit-logs?${query.toString()}`);
      setLogs(data.items);
      setTotal(data.total);
      setActions(data.actions);
      setOffset(nextOffset);
      setLoaded(true);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat audit log');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchLogs(0, INITIAL_FILTERS, 25);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApplied(filters);
    void fetchLogs(0, filters, limit);
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    void fetchLogs(0, INITIAL_FILTERS, limit);
  }

  function changeLimit(value: number) {
    setLimit(value);
    void fetchLogs(0, applied, value);
  }

  const page = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const hasPrevious = offset > 0;
  const hasNext = offset + logs.length < total;

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">
            Riwayat autentikasi dan tindakan admin. Gunakan filter untuk mempersempit aktivitas.
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => void fetchLogs(offset, applied, limit)}
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </header>

      <section className="panel">
        <form className="audit-filters" onSubmit={handleSubmit}>
          <label className="field">
            <span>Aksi</span>
            <select
              value={filters.action}
              onChange={(event) =>
                setFilters((current) => ({ ...current, action: event.target.value }))
              }
            >
              <option value="">Semua aksi</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {describeAction(action).label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Aktor</span>
            <input
              value={filters.actor}
              onChange={(event) =>
                setFilters((current) => ({ ...current, actor: event.target.value }))
              }
              placeholder="Cari username"
              maxLength={50}
            />
          </label>

          <label className="field">
            <span>Dari tanggal</span>
            <input
              type="date"
              value={filters.from}
              onChange={(event) =>
                setFilters((current) => ({ ...current, from: event.target.value }))
              }
            />
          </label>

          <label className="field">
            <span>Sampai tanggal</span>
            <input
              type="date"
              value={filters.to}
              onChange={(event) =>
                setFilters((current) => ({ ...current, to: event.target.value }))
              }
            />
          </label>

          <div className="audit-filter-actions">
            <button type="submit" className="button button-primary button-sm" disabled={loading}>
              Terapkan
            </button>
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={resetFilters}
              disabled={loading}
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {error ? (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="button button-ghost button-sm"
            onClick={() => void fetchLogs(offset, applied, limit)}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      <div className="audit-summary">
        <span>
          {total === 0
            ? 'Tidak ada log untuk filter ini.'
            : `Menampilkan ${offset + 1}-${offset + logs.length} dari ${total} log`}
        </span>
        <label className="audit-page-size">
          <span>Per halaman</span>
          <select
            value={limit}
            onChange={(event) => changeLimit(Number(event.target.value))}
            disabled={loading}
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="muted" role="status">
          Memuat audit log...
        </p>
      ) : loaded && logs.length === 0 ? (
        <section className="panel empty-state">
          <h2>Tidak ada log</h2>
          <p className="muted">Tidak ada aktivitas yang cocok dengan filter.</p>
        </section>
      ) : (
        <div className="adm-audit-list" aria-busy={loading}>
          {logs.map((log) => {
            const action = describeAction(log.action);
            const metadata = metadataEntries(log.metadata);
            const entity = entityLabel(log.entity);

            return (
              <article
                className={`adm-audit-card adm-audit-tone--${action.tone}`}
                key={log.id}
                title={log.action}
              >
                <span className="adm-audit-icon" aria-hidden="true">
                  <ToneIcon tone={action.tone} />
                </span>

                <div className="adm-audit-main">
                  <div className="adm-audit-heading">
                    <strong>{action.label}</strong>
                    <span className="adm-audit-actor">{log.actor ?? 'Sistem'}</span>
                  </div>

                  <div className="adm-audit-context">
                    {entity ? (
                      <span className="adm-audit-chip">
                        <span>{entity}</span>
                        {log.entity_id ? (
                          <code title={log.entity_id}>#{log.entity_id.slice(0, 8)}</code>
                        ) : null}
                      </span>
                    ) : null}

                    {metadata.map((item) => (
                      <span className="adm-audit-chip" key={item.key}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </span>
                    ))}
                  </div>

                  {log.ip ? <span className="adm-audit-ip">IP {log.ip}</span> : null}
                </div>

                <time className="adm-audit-time" dateTime={log.created_at}>
                  {formatTimestamp(log.created_at)}
                </time>
              </article>
            );
          })}
        </div>
      )}

      <div className="pagination">
        <span className="muted">
          Halaman {page} dari {totalPages}
        </span>
        <div className="pager-actions">
          <button
            type="button"
            className="button button-ghost button-sm"
            onClick={() => void fetchLogs(Math.max(0, offset - limit), applied, limit)}
            disabled={!hasPrevious || loading}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="button button-ghost button-sm"
            onClick={() => void fetchLogs(offset + limit, applied, limit)}
            disabled={!hasNext || loading}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>
  );
}
