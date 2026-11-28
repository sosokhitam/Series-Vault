import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { apiFetch } from '../lib/api';
import { FALLBACK_POSTER } from '../lib/media';
import { BrandLogoIcon, ChevronLeftIcon, StarIcon } from './Icons';
import type { Film } from '../types';

type AuthShellProps = {
  mode: 'login' | 'register';
  children: ReactNode;
};

export function AuthShell({ mode, children }: AuthShellProps) {
  const [featured, setFeatured] = useState<Film[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch<{ items: Film[] }>('/films?limit=6&sort=created_at&order=desc')
      .then((data) => {
        if (active) setFeatured(data.items.slice(0, 4));
      })
      .catch(() => {
        // Non-fatal: backdrop still looks great without poster strip
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="auth-cinema">
      {/* Full-bleed Action Movie Backdrop */}
      <div className="auth-cinema-bg" aria-hidden="true" />
      <div className="auth-cinema-vignette" aria-hidden="true" />
      <div className="auth-cinema-glow" aria-hidden="true" />

      <Link to="/" className="auth-back-btn" aria-label="Kembali ke halaman utama">
        <ChevronLeftIcon width={16} height={16} />
        <span>Kembali</span>
      </Link>

      <div className="auth-cinema-container">
        {/* Left Cinematic Showcase */}
        <div className="auth-showcase">
          <div className="auth-showcase-badge">
            <BrandLogoIcon width={20} height={20} />
            <span>SeriesVault Cinema</span>
          </div>

          <h2 className="auth-showcase-title">
            {mode === 'login' ? (
              <>
                Aksi Tanpa Batas,{' '}
                <span className="auth-showcase-accent">Koleksi Pribadimu</span> Menunggu.
              </>
            ) : (
              <>
                Mulai Petualangan{' '}
                <span className="auth-showcase-accent">Film &amp; Serial</span> Favoritmu.
              </>
            )}
          </h2>

          <p className="auth-showcase-desc">
            {mode === 'login'
              ? 'Masuk untuk mengakses watchlist pribadimu, lanjutkan daftar tontonan akhir pekan, dan bagikan ulasan film terbaik.'
              : 'Buat akun gratis dalam hitungan detik untuk menyusun watchlist kustom, memberi rating bintang, dan melacak selera genremu.'}
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <span className="auth-highlight-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
              </span>
              <div>
                <strong>Watchlist Kustom</strong>
                <span>Kelompokkan film &amp; serial sesuai mood</span>
              </div>
            </div>

            <div className="auth-highlight-item">
              <span className="auth-highlight-icon" aria-hidden="true">
                <StarIcon width={16} height={16} />
              </span>
              <div>
                <strong>Rating &amp; Ulasan Asli</strong>
                <span>Nilai dan review judul yang sudah ditonton</span>
              </div>
            </div>
          </div>

          {featured.length > 0 ? (
            <div className="auth-poster-strip" aria-label="Film populer di katalog">
              <span className="auth-poster-strip-label">Sedang Populer di Katalog</span>
              <div className="auth-poster-strip-row">
                {featured.map((film) => (
                  <div key={film.id} className="auth-mini-poster" title={film.title}>
                    <img
                      src={film.poster_url || FALLBACK_POSTER}
                      alt={film.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Right Form Card */}
        <div className="auth-card-wrap">{children}</div>
      </div>
    </section>
  );
}
