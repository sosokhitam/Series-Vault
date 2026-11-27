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

const INITIAL_FILTERS: Filters = { action: '', actor: '', from: '', to: '' };

function formatMetadata(metadata: Record<string, unknown>) {
  const entries = Object.entries(metadata);

  if (entries.length === 0) {
    return '—';
  }

  return entries
    .map(
      ([key, value]) =>
        `${key}=${typeof value === 'object' ? JSON.stringify(value) : String(value)}`
    )
    .join(', ');
}

function toDateBoundary(value: string, endOfDay: boolean) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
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
            Jejak login, logout, dan aksi admin. Data tidak dihapus; gunakan filter dan
            pagination untuk menelusuri riwayat.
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
              onChange={(event) => setFilters((current) => ({ ...current, action: event.target.value }))}
            >
              <option value="">Semua aksi</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Aktor</span>
            <input
              value={filters.actor}
              onChange={(event) => setFilters((current) => ({ ...current, actor: event.target.value }))}
              placeholder="username"
              maxLength={50}
            />
          </label>

          <label className="field">
            <span>Dari tanggal</span>
            <input
              type="date"
              value={filters.from}
              onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
            />
          </label>

          <label className="field">
            <span>Sampai tanggal</span>
            <input
              type="date"
              value={filters.to}
              onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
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
            : `Menampilkan ${offset + 1}–${offset + logs.length} dari ${total} log`}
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
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Aktor</th>
                <th>Aksi</th>
                <th>Entitas</th>
                <th>IP</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="table-mono">
                    {new Date(log.created_at).toLocaleString('id-ID')}
                  </td>
                  <td>{log.actor ?? '—'}</td>
                  <td>
                    <span className="chip">{log.action}</span>
                  </td>
                  <td>
                    {log.entity ?? '—'}
                    {log.entity_id ? (
                      <div className="table-sub table-mono">{log.entity_id.slice(0, 8)}...</div>
                    ) : null}
                  </td>
                  <td className="table-mono">{log.ip ?? '—'}</td>
                  <td className="table-metadata">{formatMetadata(log.metadata)}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
