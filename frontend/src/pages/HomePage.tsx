import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import {
  ArrowRightIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CloseIcon,
  GamepadIcon,
  MaskIcon,
  SmileyIcon,
  StarIcon,
  TvIcon
} from '../components/Icons';
import type { Film } from '../types';

function fallbackImage(width: number, height: number, label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#0f172a"/><text x="50%" y="50%" fill="#64748b" font-family="system-ui, sans-serif" font-size="${Math.round(width / 18)}" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const FALLBACK_POSTER = fallbackImage(500, 750, 'No Poster');
const FALLBACK_BACKDROP = fallbackImage(1280, 720, 'SeriesVault');

type HomeCategory = {
  id: string;
  name: string;
  matchKey: string;
  icon: 'film' | 'serial' | 'action' | 'drama' | 'scifi' | 'comedy';
};

function splitGenres(genre: string | null) {
  return genre
    ? genre
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

function kindLabel(kind: Film['kind']) {
  return kind === 'SERIES' ? 'Serial' : 'Film';
}

function formatDuration(minutes: number | null) {
  return minutes ? `${minutes} mnt` : '—';
}

function cssUrl(value: string) {
  return `url("${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;
}

function iconForGenre(name: string): HomeCategory['icon'] {
  const value = name.toLowerCase();

  if (value.includes('action')) return 'action';
  if (value.includes('drama')) return 'drama';
  if (value.includes('sci-fi') || value.includes('scifi')) return 'scifi';
  if (value.includes('komedi') || value.includes('comedy')) return 'comedy';

  return 'film';
}

export function HomePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [films, setFilms] = useState<Film[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState<Film | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const searchQuery = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || '';

  useEffect(() => {
    let active = true;

    apiFetch<{ items: Film[] }>('/films?limit=50&sort=created_at&order=desc')
      .then((data) => {
        if (active) setFilms(data.items);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Gagal memuat katalog');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const heroFilms = films.slice(0, 3);
  const activeFilm = heroFilms[activeSlideIndex] ?? heroFilms[0] ?? null;

  useEffect(() => {
    if (heroFilms.length < 2) return;

    const timer = setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % heroFilms.length);
    }, 8000);

    return () => clearInterval(timer);
  }, [heroFilms.length]);

  const categories = useMemo(() => {
    const map = new Map<string, HomeCategory>();
    const base: HomeCategory[] = [
      { id: 'film', name: 'Film', matchKey: 'Film', icon: 'film' },
      { id: 'serial', name: 'Serial', matchKey: 'Serial', icon: 'serial' }
    ];

    for (const category of base) {
      map.set(category.name.toLowerCase(), category);
    }

    for (const film of films) {
      for (const genre of splitGenres(film.genre)) {
        const key = genre.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            id: key.replace(/\s+/g, '-'),
            name: genre,
            matchKey: genre,
            icon: iconForGenre(genre)
          });
        }
      }
    }

    return Array.from(map.values()).slice(0, 8);
  }, [films]);

  const filteredMovies = useMemo(() => {
    let result = films;

    if (activeCategory) {
      const target = activeCategory.toLowerCase();
      result = result.filter(
        (film) =>
          kindLabel(film.kind).toLowerCase() === target ||
          splitGenres(film.genre).some((genre) => genre.toLowerCase() === target)
      );
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (film) =>
          film.title.toLowerCase().includes(query) ||
          (film.synopsis ?? '').toLowerCase().includes(query) ||
          (film.director ?? '').toLowerCase().includes(query) ||
          splitGenres(film.genre).some((genre) => genre.toLowerCase().includes(query))
      );
    }

    return result;
  }, [films, activeCategory, searchQuery]);

  function handleCategoryClick(matchKey: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (activeCategory.toLowerCase() === matchKey.toLowerCase()) {
      nextParams.delete('category');
    } else {
      nextParams.set('category', matchKey);
    }

    setSearchParams(nextParams);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
  }

  function scrollCarousel(direction: 'left' | 'right') {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction === 'left' ? -320 : 320,
      behavior: 'smooth'
    });
  }

  function renderCategoryIcon(icon: HomeCategory['icon']) {
    switch (icon) {
      case 'film':
        return <ClapperboardIcon className="cat-icon" />;
      case 'serial':
        return <TvIcon className="cat-icon" />;
      case 'action':
        return <StarIcon className="cat-icon" />;
      case 'drama':
        return <MaskIcon className="cat-icon" />;
      case 'scifi':
        return <GamepadIcon className="cat-icon" />;
      case 'comedy':
        return <SmileyIcon className="cat-icon" />;
      default:
        return <StarIcon className="cat-icon" />;
    }
  }

  const heroGenres = activeFilm ? splitGenres(activeFilm.genre) : [];
  const heroTitleWords = activeFilm ? activeFilm.title.split(' ') : [];
  const heroLastWord = heroTitleWords.length > 0 ? heroTitleWords[heroTitleWords.length - 1] : '';
  const heroTitlePrefix = heroTitleWords.slice(0, -1).join(' ');
  const heroBackdrop = activeFilm?.backdrop_url || activeFilm?.poster_url || FALLBACK_BACKDROP;

  return (
    <div className="home-container">
      <section
        className="hero-section"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(12, 14, 20, 0.98) 0%, rgba(12, 14, 20, 0.88) 36%, rgba(12, 14, 20, 0.45) 68%, rgba(12, 14, 20, 0.1) 100%), ${cssUrl(heroBackdrop)}`
        }}
      >
        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-text">
                {activeFilm
                  ? `${kindLabel(activeFilm.kind).toUpperCase()} · ${heroGenres.slice(0, 2).join(' · ') || 'KATALOG'}`
                  : 'KATALOG MINI FILM & SERIAL'}
              </span>
              <span className="hero-eyebrow-line" />
            </div>

            <h1 className="hero-title">
              {activeFilm ? (
                <>
                  {heroTitlePrefix ? (
                    <>
                      {heroTitlePrefix}
                      <br />
                    </>
                  ) : null}
                  <span className="hero-title-highlight">{heroLastWord}</span>
                </>
              ) : (
                <>
                  Katalog film &amp; serial
                  <br />
                  <span className="hero-title-highlight">SeriesVault</span>
                </>
              )}
            </h1>

            <p className="hero-description">
              {activeFilm?.synopsis ??
                'Jelajahi film dan serial, beri rating, dan simpan daftar tontonan pribadi. Tanpa streaming, hanya katalog.'}
            </p>

            <div className="hero-actions">
              <a href="#rekomendasi" className="hero-btn-primary">
                <span>Jelajahi Katalog</span>
              </a>

              {activeFilm ? (
                <button
                  type="button"
                  className="hero-btn-secondary"
                  onClick={() => setSelectedMovie(activeFilm)}
                >
                  <span>Lihat Detail</span>
                  <ChevronRightIcon className="chevron-icon-svg" />
                </button>
              ) : null}
            </div>

          </div>

          {heroFilms.length > 1 ? (
            <div className="hero-dots-container">
              {heroFilms.map((film, index) => (
                <button
                  key={film.id}
                  type="button"
                  className={index === activeSlideIndex ? 'hero-dot hero-dot-active' : 'hero-dot'}
                  onClick={() => setActiveSlideIndex(index)}
                  aria-label={`Tampilkan ${film.title}`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {(activeCategory || searchQuery) && (
        <div className="filter-status-bar">
          <span>
            Menampilkan hasil untuk:
            {activeCategory && <strong className="filter-tag">{activeCategory}</strong>}
            {searchQuery && <strong className="filter-tag">"{searchQuery}"</strong>}
            ({filteredMovies.length} judul ditemukan)
          </span>
          <button type="button" onClick={clearFilters} className="clear-filter-btn">
            Reset Filter
          </button>
        </div>
      )}

      <section id="rekomendasi" className="movie-section">
        <div className="section-header">
          <div className="section-title-box">
            <span className="section-accent-bar" />
            <h2 className="section-title">
              {activeCategory || searchQuery ? 'Hasil Pencarian' : 'Katalog Terbaru'}
            </h2>
          </div>
          <button
            type="button"
            className="section-more-link"
            onClick={() => {
              const element = carouselRef.current;
              if (element) {
                element.scrollTo({ left: element.scrollWidth, behavior: 'smooth' });
              }
            }}
          >
            <span>Lihat Semua</span>
            <ArrowRightIcon />
          </button>
        </div>

        <div className="carousel-wrapper">
          <div className="movie-cards-row" ref={carouselRef}>
            {filteredMovies.map((film) => (
              <article
                key={film.id}
                className="movie-card"
                onClick={() => setSelectedMovie(film)}
                tabIndex={0}
                role="button"
                aria-label={`Buka detail ${film.title}`}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    setSelectedMovie(film);
                  }
                }}
              >
                <div className="card-media">
                  <img
                    src={film.poster_url || FALLBACK_POSTER}
                    alt={film.title}
                    className="card-image"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />
                  <div
                    className="card-rating-badge"
                    title={`${film.rating_count} rating`}
                  >
                    <StarIcon className="badge-star-icon" />
                    <span>{film.average_rating.toFixed(1)}</span>
                  </div>
                  <div className="card-overlay" />
                  <div className="card-title-box card-title-default">
                    <span className="card-display-title">{film.title}</span>
                  </div>
                </div>
              </article>
            ))}

            {loading ? (
              <div className="empty-movies-notice">
                <p>Memuat katalog...</p>
              </div>
            ) : null}

            {!loading && error ? (
              <div className="empty-movies-notice">
                <p>Gagal memuat katalog: {error}</p>
              </div>
            ) : null}

            {!loading && !error && filteredMovies.length === 0 ? (
              <div className="empty-movies-notice">
                <p>Tidak ada film atau serial yang cocok.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="button-pill button-pill-orange"
                >
                  Tampilkan Semua
                </button>
              </div>
            ) : null}
          </div>

          {filteredMovies.length > 5 ? (
            <button
              type="button"
              className="carousel-control-btn carousel-control-right"
              onClick={() => scrollCarousel('right')}
              aria-label="Geser ke kanan"
              title="Lihat lainnya"
            >
              <ChevronRightIcon />
            </button>
          ) : null}
        </div>
      </section>

      <section className="category-section">
        <div className="section-header">
          <div className="section-title-box">
            <span className="section-accent-bar" />
            <h2 className="section-title">Kategori</h2>
          </div>
          <button type="button" className="section-more-link" onClick={clearFilters}>
            <span>Lihat Semua</span>
            <ArrowRightIcon />
          </button>
        </div>

        <div className="categories-grid">
          {categories.map((category) => {
            const isSelected = activeCategory.toLowerCase() === category.matchKey.toLowerCase();

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryClick(category.matchKey)}
                className={`category-card ${isSelected ? 'category-card-active' : ''}`}
                aria-pressed={isSelected}
              >
                <div className="category-icon-wrapper">{renderCategoryIcon(category.icon)}</div>
                <span className="category-label">{category.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {selectedMovie ? (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedMovie(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(14, 18, 26, 0.85) 0%, rgba(14, 18, 26, 0.98) 55%), ${cssUrl(selectedMovie.backdrop_url || selectedMovie.poster_url || FALLBACK_BACKDROP)}`
            }}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setSelectedMovie(null)}
              aria-label="Tutup modal"
            >
              <CloseIcon />
            </button>

            <div className="modal-body">
              <div className="modal-poster-col">
                <img
                  src={selectedMovie.poster_url || FALLBACK_POSTER}
                  alt={selectedMovie.title}
                  className="modal-poster-img"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.src = FALLBACK_POSTER;
                  }}
                />
              </div>

              <div className="modal-info-col">
                <div className="modal-header-meta">
                  <span className="modal-type-badge">{kindLabel(selectedMovie.kind)}</span>
                  <div className="modal-rating">
                    <StarIcon className="badge-star-icon" />
                    <strong>{selectedMovie.average_rating.toFixed(1)}</strong>
                    <span className="modal-rating-max">/ 5</span>
                    <span className="modal-rating-max">
                      ({selectedMovie.rating_count} rating)
                    </span>
                  </div>
                  {selectedMovie.release_year ? (
                    <span className="modal-year">{selectedMovie.release_year}</span>
                  ) : null}
                  <span className="modal-duration">
                    {formatDuration(selectedMovie.duration_minutes)}
                  </span>
                </div>

                <h2 className="modal-title">{selectedMovie.title}</h2>

                <div className="modal-genres">
                  {splitGenres(selectedMovie.genre).map((genre) => (
                    <span key={genre} className="genre-pill">
                      {genre}
                    </span>
                  ))}
                </div>

                <p className="modal-overview">{selectedMovie.synopsis ?? 'Belum ada sinopsis.'}</p>

                <div className="modal-credits">
                  {selectedMovie.director ? (
                    <div className="credit-row">
                      <span className="credit-label">Sutradara / Pembuat:</span>
                      <span className="credit-value">{selectedMovie.director}</span>
                    </div>
                  ) : null}
                  {selectedMovie.cast_members ? (
                    <div className="credit-row">
                      <span className="credit-label">Pemeran Utama:</span>
                      <span className="credit-value">{selectedMovie.cast_members}</span>
                    </div>
                  ) : null}
                </div>

                <p className="muted">
                  Ini katalog metadata. SeriesVault tidak menyediakan streaming atau tautan
                  menonton.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="home-system-footer">
        <details className="system-details-accordion">
          <summary className="system-details-summary">
            <span className="system-indicator-dot" />
            <span>Spesifikasi &amp; Keamanan Sistem SeriesVault</span>
            <span className="system-details-arrow">▾</span>
          </summary>
          <div className="system-details-content">
            <div className="system-spec-grid">
              <div className="spec-item">
                <span className="spec-label">Role Akses</span>
                <strong className="spec-value">Admin &amp; User RBAC</strong>
              </div>
              <div className="spec-item">
                <span className="spec-label">Database</span>
                <strong className="spec-value">PostgreSQL Supabase</strong>
              </div>
              <div className="spec-item">
                <span className="spec-label">Hash Password</span>
                <strong className="spec-value">bcrypt cost 12</strong>
              </div>
              <div className="spec-item">
                <span className="spec-label">Sesi &amp; CSRF</span>
                <strong className="spec-value">HttpOnly Cookie + Session Token</strong>
              </div>
            </div>
            <p className="system-status-note">
              {user
                ? `Masuk sebagai ${user.username} (${user.role === 'ADMIN' ? 'Administrator' : 'User'}).`
                : 'Login untuk memberi rating dan menyimpan playlist pribadi.'}
            </p>
          </div>
        </details>
      </footer>
    </div>
  );
}
