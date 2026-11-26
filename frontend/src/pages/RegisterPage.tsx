import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthShell } from '../components/AuthShell';
import { PasswordInput } from '../components/PasswordInput';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hasMinLen = password.length >= 8;
  const hasLowerUpper = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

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
    <AuthShell mode="register">
      <div className="auth-card auth-card--cinema">
        <div className="auth-card-head">
          <span className="eyebrow">Akun baru</span>
          <h1>Registrasi User</h1>
          <p className="auth-subtitle">
            Buat akun untuk menyimpan watchlist dan memberi rating. Akun Admin hanya dibuat melalui CLI server.
          </p>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="3–24 huruf, angka, atau underscore"
              autoComplete="username"
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9_]{3,24}"
              required
              autoFocus
            />
          </label>

          <div className="field">
            <label htmlFor="register-password">Password</label>
            <PasswordInput
              id="register-password"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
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
              placeholder="Ketik ulang password"
              minLength={8}
              maxLength={72}
            />
          </div>

          <ul className="auth-pw-checklist" aria-label="Syarat password">
            <li className={hasMinLen ? 'valid' : ''}>
              <span className="auth-pw-dot" aria-hidden="true">{hasMinLen ? '✓' : '•'}</span>
              Minimal 8 karakter
            </li>
            <li className={hasLowerUpper ? 'valid' : ''}>
              <span className="auth-pw-dot" aria-hidden="true">{hasLowerUpper ? '✓' : '•'}</span>
              Mengandung huruf kecil &amp; huruf besar
            </li>
            <li className={hasDigit ? 'valid' : ''}>
              <span className="auth-pw-dot" aria-hidden="true">{hasDigit ? '✓' : '•'}</span>
              Mengandung setidaknya satu angka
            </li>
            {confirmPassword.length > 0 ? (
              <li className={passwordsMatch ? 'valid' : 'invalid'}>
                <span className="auth-pw-dot" aria-hidden="true">{passwordsMatch ? '✓' : '✕'}</span>
                {passwordsMatch ? 'Konfirmasi password cocok' : 'Konfirmasi password belum cocok'}
              </li>
            ) : null}
          </ul>

          {error ? <p className="alert alert-error">{error}</p> : null}

          <button type="submit" className="button button-primary auth-submit-btn" disabled={busy}>
            {busy ? 'Memproses...' : 'Daftar dan Masuk'}
          </button>
        </form>

        <p className="auth-footer">
          Sudah punya akun? <Link to="/login">Masuk di sini</Link>
        </p>
      </div>
    </AuthShell>
  );
}
