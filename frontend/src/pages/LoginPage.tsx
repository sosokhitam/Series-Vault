import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthShell } from '../components/AuthShell';
import { PasswordInput } from '../components/PasswordInput';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const user = await login(username, password);
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Terjadi kesalahan');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell mode="login">
      <div className="auth-card auth-card--cinema">
        <div className="auth-card-head">
          <span className="eyebrow">Selamat datang kembali</span>
          <h1>Masuk ke SeriesVault</h1>
          <p className="auth-subtitle">
            Gunakan username dan password akun Anda. Admin akan diarahkan ke panel khusus.
          </p>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Masukkan username"
              autoComplete="username"
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9_]{3,24}"
              required
              autoFocus
            />
          </label>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <PasswordInput
              id="login-password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Masukkan password"
              minLength={8}
              maxLength={72}
            />
          </div>

          {error ? <p className="alert alert-error">{error}</p> : null}

          <button type="submit" className="button button-primary auth-submit-btn" disabled={busy}>
            {busy ? 'Memproses...' : 'Masuk Sekarang'}
          </button>
        </form>

        <p className="auth-footer">
          Belum punya akun? <Link to="/register">Registrasi gratis</Link>
        </p>
      </div>
    </AuthShell>
  );
}
