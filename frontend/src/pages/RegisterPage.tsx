import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { PasswordInput } from '../components/PasswordInput';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const user = await register(username, password);
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Terjadi kesalahan');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">Akun baru</span>
        <h1>Registrasi User</h1>
        <p className="auth-subtitle">
          Buat akun untuk menyimpan playlist dan memberi rating. Akun Admin hanya
          dibuat melalui CLI server.
        </p>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="3-24 huruf, angka, atau underscore"
              autoComplete="username"
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9_]{3,24}"
              required
            />
          </label>

          <div className="field">
            <label htmlFor="register-password">Password</label>
            <PasswordInput
              id="register-password"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="minimal 8 karakter"
              minLength={8}
              maxLength={72}
            />
          </div>

          <div className="field">
            <label htmlFor="register-confirm-password">Ulangi password</label>
            <PasswordInput
              id="register-confirm-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="ketik ulang password"
              minLength={8}
              maxLength={72}
            />
          </div>

          <ul className="form-hint">
            <li>Minimal 8 karakter</li>
            <li>Mengandung huruf kecil dan huruf besar</li>
            <li>Mengandung setidaknya satu angka</li>
          </ul>

          {error ? <p className="alert alert-error">{error}</p> : null}

          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Memproses...' : 'Daftar dan masuk'}
          </button>
        </form>

        <p className="auth-footer">
          Sudah punya akun? <Link to="/login">Login</Link>
        </p>
      </div>
    </section>
  );
}
