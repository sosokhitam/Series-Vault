import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { AuditLog } from '../types';

function formatMetadata(metadata: Record<string, unknown>) {
  const entries = Object.entries(metadata);

  if (entries.length === 0) {
    return '—';
  }

  return entries
    .map(([key, value]) => `${key}=${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    .join(', ');
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadLogs() {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<{ items: AuditLog[] }>('/admin/audit-logs?limit=100');
      setLogs(data.items);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat audit log');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLogs();
  }, []);

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">
            100 aktivitas terakhir: login, logout, perubahan katalog, dan status pengguna.
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => void loadLogs()}
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </header>

      {error ? <p className="alert alert-error">{error}</p> : null}

      {loading ? (
        <p className="muted">Memuat audit log...</p>
      ) : logs.length === 0 ? (
        <section className="panel empty-state">
          <h2>Belum ada aktivitas</h2>
          <p className="muted">Audit log akan terisi setelah ada login atau aksi admin.</p>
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
    </div>
  );
}
