import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import type { AdminUser } from '../types';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadUsers() {
    setLoading(true);
    setLoaded(false);
    setError(null);

    try {
      const data = await apiFetch<{ items: AdminUser[] }>('/admin/users');
      setUsers(data.items);
      setLoaded(true);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal memuat pengguna');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function toggleStatus(target: AdminUser) {
    if (target.role !== 'USER') {
      return;
    }

    if (target.is_active && !window.confirm(`Nonaktifkan akun "${target.username}"?`)) {
      return;
    }

    setBusyId(target.id);
    setError(null);
    setNotice(null);

    try {
      const data = await apiFetch<{ user: AdminUser }>(`/admin/users/${target.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !target.is_active })
      });

      setUsers((current) => current.map((item) => (item.id === target.id ? data.user : item)));
      setNotice(
        `Akun "${target.username}" ${data.user.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Gagal mengubah status');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Panel Admin</span>
          <h1 className="page-title">Pengguna</h1>
          <p className="page-subtitle">
            Lihat akun terdaftar dan atur status aktif/nonaktif untuk akun USER.
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => void loadUsers()}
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
            onClick={() => void loadUsers()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Coba lagi'}
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="muted" role="status">
          Memuat pengguna...
        </p>
      ) : loaded && users.length === 0 ? (
        <section className="panel empty-state">
          <h2>Belum ada pengguna</h2>
          <p className="muted">Akun yang terdaftar akan tampil di sini.</p>
        </section>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Dibuat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item) => {
                const isSelf = item.id === currentUser?.id;
                return (
                  <tr key={item.id}>
                    <td data-label="Username">
                      <div className="table-title">
                        {item.username}
                        {isSelf ? <span className="table-sub"> (Anda)</span> : null}
                      </div>
                    </td>
                    <td data-label="Role">
                      <span className={item.role === 'ADMIN' ? 'chip admin' : 'chip'}>
                        {item.role}
                      </span>
                    </td>
                    <td data-label="Status">
                      <span className={item.is_active ? 'chip good' : 'chip danger'}>
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="table-mono" data-label="Dibuat">
                      {new Date(item.created_at).toLocaleDateString('id-ID')}
                    </td>
                    <td data-label="Aksi">
                      {item.role === 'USER' ? (
                        <button
                          type="button"
                          className={item.is_active ? 'text-button danger' : 'text-button'}
                          onClick={() => void toggleStatus(item)}
                          disabled={busyId === item.id}
                        >
                          {busyId === item.id
                            ? 'Memproses...'
                            : item.is_active
                              ? 'Nonaktifkan'
                              : 'Aktifkan'}
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
