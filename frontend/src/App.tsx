import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFetch, clearCsrfToken, setCsrfToken } from './lib/api';

type Health = {
  status: string;
  service: string;
  database: 'ok' | 'unreachable';
  timestamp: string;
};

type User = {
  id: string;
  username: string;
  role: 'USER' | 'ADMIN';
};

type AuthResponse = {
  user: User;
  csrfToken: string;
};

type Mode = 'login' | 'register';

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch<Health>('/health')
      .then(setHealth)
      .catch((reason: unknown) => {
        setHealthError(reason instanceof Error ? reason.message : 'Unknown error');
      });

    apiFetch<AuthResponse>('/me')
      .then((data) => {
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch(() => setUser(null));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      if (mode === 'register') {
        await apiFetch<AuthResponse>('/register', {
          method: 'POST',
          body: JSON.stringify({ username, password })
        });
      }

      const data = await apiFetch<AuthResponse>('/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });

      setUser(data.user);
      setCsrfToken(data.csrfToken);
      setPassword('');
      setMessage(mode === 'register' ? 'Akun dibuat dan berhasil login.' : null);
    } catch (reason: unknown) {
      setMessage(reason instanceof Error ? reason.message : 'Terjadi kesalahan');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/logout', { method: 'POST' });
    } catch {
      setMessage('Gagal logout di server, cookie lokal dibersihkan.');
    }

    clearCsrfToken();
    setUser(null);
    setMessage('Berhasil logout.');
  }

  function switchMode(next: Mode) {
    setMode(next);
    setMessage(null);
  }

  return (
    <main className="page">
      <section className="card">
        <p className="eyebrow">Tugas Besar KDPL</p>
        <h1>SeriesVault</h1>
        <p className="subtitle">
          Katalog dan watchlist serial pribadi. Frontend React + Vite, backend
          Express, database PostgreSQL (Supabase).
        </p>

        <div className="status">
          {healthError ? (
            <p className="bad">API tidak terjangkau: {healthError}</p>
          ) : health ? (
            <p className="status-line">
              <span className="chip good">API {health.status}</span>
              <span className={health.database === 'ok' ? 'chip good' : 'chip warn'}>
                Database {health.database}
              </span>
            </p>
          ) : (
            <p className="muted">Menghubungi API...</p>
          )}
        </div>

        {user ? (
          <div className="account">
            <p className="account-name">
              Masuk sebagai <strong>{user.username}</strong>
            </p>
            <span className={user.role === 'ADMIN' ? 'chip admin' : 'chip'}>
              role: {user.role}
            </span>
            <p className="muted">
              Halaman katalog dan playlist akan menyusul. Untuk sementara, gunakan
              tombol di bawah untuk menguji sesi login.
            </p>
            <button type="button" className="secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : (
          <form className="form" onSubmit={handleSubmit}>
            <div className="tabs">
              <button
                type="button"
                className={mode === 'login' ? 'tab active' : 'tab'}
                onClick={() => switchMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'tab active' : 'tab'}
                onClick={() => switchMode('register')}
              >
                Registrasi
              </button>
            </div>

            <label className="field">
              <span>Username</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="contoh: agus_104"
                autoComplete="username"
                minLength={3}
                maxLength={24}
                pattern="[A-Za-z0-9_]{3,24}"
                required
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="min. 8 karakter, ada huruf besar/kecil & angka"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={8}
                maxLength={72}
                required
              />
            </label>

            <button type="submit" disabled={busy}>
              {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar lalu masuk'}
            </button>

            {message ? <p className="message">{message}</p> : null}
          </form>
        )}

        <p className="hint">
          Jika Database <strong>unreachable</strong>, cek <code>DATABASE_URL</code> di{' '}
          <code>backend/.env</code> lalu restart container.
        </p>
      </section>
    </main>
  );
}
