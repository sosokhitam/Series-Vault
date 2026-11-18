import { useState, useRef, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  HERO_SLIDES,
  POPULAR_CATEGORIES,
  MOVIES_DATA,
  type Movie
} from '../data/movies';
import {
  PlayIcon,
  StarIcon,
  ClapperboardIcon,
  TvIcon,
  MaskIcon,
  GamepadIcon,
  SmileyIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  BookmarkIcon
} from '../components/Icons';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active hero slide index
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Selected movie for modal detail
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  // Feedback toast for playlist action
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Carousel ref for horizontal scrolling
  const carouselRef = useRef<HTMLDivElement>(null);

  // Active filters from query params
  const searchQuery = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || '';

  // Filter movies based on search query and active category
  const filteredMovies = useMemo(() => {
    let result = MOVIES_DATA;

    if (activeCategory) {
      result = result.filter((m) =>
        m.type.toLowerCase() === activeCategory.toLowerCase() ||
        m.categories.some((c) => c.toLowerCase() === activeCategory.toLowerCase())
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.overview.toLowerCase().includes(q) ||
          m.directorOrCreator.toLowerCase().includes(q) ||
          m.categories.some((c) => c.toLowerCase() === activeCategory.toLowerCase())
      );
    }

    return result;
  }, [searchQuery, activeCategory]);

  const activeSlide = HERO_SLIDES[activeSlideIndex] || HERO_SLIDES[0];

  function handleCategoryClick(matchKey: string) {
    const newParams = new URLSearchParams(searchParams);
    if (activeCategory.toLowerCase() === matchKey.toLowerCase()) {
      newParams.delete('category');
    } else {
      newParams.set('category', matchKey);
    }
    setSearchParams(newParams);
  }

  function clearFilters() {
    const newParams = new URLSearchParams();
    setSearchParams(newParams);
  }

  function scrollCarousel(direction: 'left' | 'right') {
    if (!carouselRef.current) return;
    const scrollAmount = 300;
    carouselRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    });
  }

  function handleAddToPlaylist(movie: Movie) {
    if (!user) {
      navigate('/login');
      return;
    }
    setToastMessage(`"${movie.title}" berhasil ditambahkan ke Playlist!`);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }

  // Render Category Icon dynamically
  function renderCategoryIcon(iconName: string) {
    switch (iconName) {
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

  return (
    <div className="home-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <BookmarkIcon />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Section */}
      <section
        className="hero-section"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(12, 14, 20, 0.98) 0%, rgba(12, 14, 20, 0.88) 36%, rgba(12, 14, 20, 0.45) 68%, rgba(12, 14, 20, 0.1) 100%), url('${activeSlide.backgroundImage}')`
        }}
      >
        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-text">{activeSlide.badge}</span>
              <span className="hero-eyebrow-line" />
            </div>

            <h1 className="hero-title">
              {activeSlide.titleLine1}
              <br />
              {activeSlide.titleLine2}
              <br />
              <span className="hero-title-highlight">{activeSlide.titleHighlight}</span>
            </h1>

            <p className="hero-description">{activeSlide.description}</p>

            <div className="hero-actions">
              <a href="#rekomendasi" className="hero-btn-primary">
                <PlayIcon className="play-icon-svg" />
                <span>{activeSlide.ctaText}</span>
              </a>

              <button
                type="button"
                className="hero-btn-secondary"
                onClick={() => {
                  const firstMovie = filteredMovies[0] || MOVIES_DATA[0];
                  setSelectedMovie(firstMovie);
                }}
              >
                <span>{activeSlide.secondaryText}</span>
                <ChevronRightIcon className="chevron-icon-svg" />
              </button>
            </div>
          </div>


        </div>
      </section>

      {/* Filter status banner if active */}
      {(activeCategory || searchQuery) && (
        <div className="filter-status-bar">
          <span>
            Menampilkan hasil untuk:
            {activeCategory && <strong className="filter-tag">{activeCategory}</strong>}
            {searchQuery && <strong className="filter-tag">"{searchQuery}"</strong>}
            ({filteredMovies.length} tontonan ditemukan)
          </span>
          <button type="button" onClick={clearFilters} className="clear-filter-btn">
            Reset Filter
          </button>
        </div>
      )}

      {/* Section 1: Rekomendasi untukmu */}
      <section id="rekomendasi" className="movie-section">
        <div className="section-header">
          <div className="section-title-box">
            <span className="section-accent-bar" />
            <h2 className="section-title">Rekomendasi untukmu</h2>
          </div>
          <button
            type="button"
            className="section-more-link"
            onClick={() => {
              const el = carouselRef.current;
              if (el) {
                el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
              }
            }}
          >
            <span>Lihat Semua</span>
            <ArrowRightIcon />
          </button>
        </div>

        <div className="carousel-wrapper">
          <div className="movie-cards-row" ref={carouselRef}>
            {filteredMovies.map((movie) => (
              <article
                key={movie.id}
                className="movie-card"
                onClick={() => setSelectedMovie(movie)}
                tabIndex={0}
                role="button"
                aria-label={`Buka detail ${movie.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedMovie(movie);
                  }
                }}
              >
                <div className="card-media">
                  <img
                    src={movie.posterUrl}
                    alt={movie.title}
                    className="card-image"
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.src !== movie.fallbackPosterUrl) {
                        e.currentTarget.src = movie.fallbackPosterUrl;
                      }
                    }}
                  />
                  <div className="card-rating-badge">
                    <StarIcon className="badge-star-icon" />
                    <span>{movie.rating.toFixed(1)}</span>
                  </div>
                  <div className="card-overlay" />
                  <div className={`card-title-box card-title-${movie.titleStyle || 'default'}`}>
                    <span className="card-display-title">{movie.displayTitle}</span>
                  </div>
                </div>
              </article>
            ))}

            {filteredMovies.length === 0 && (
              <div className="empty-movies-notice">
                <p>Tidak ada film atau serial yang cocok dengan pencarian.</p>
                <button type="button" onClick={clearFilters} className="button-pill button-pill-orange">
                  Tampilkan Semua Tontonan
                </button>
              </div>
            )}
          </div>

          {/* Carousel Next Navigation Button */}
          {filteredMovies.length > 5 && (
            <button
              type="button"
              className="carousel-control-btn carousel-control-right"
              onClick={() => scrollCarousel('right')}
              aria-label="Geser ke kanan"
              title="Lihat lainnya"
            >
              <ChevronRightIcon />
            </button>
          )}
        </div>
      </section>

      {/* Section 2: Kategori Populer */}
      <section className="category-section">
        <div className="section-header">
          <div className="section-title-box">
            <span className="section-accent-bar" />
            <h2 className="section-title">Kategori Populer</h2>
          </div>
          <button
            type="button"
            className="section-more-link"
            onClick={clearFilters}
          >
            <span>Lihat Semua</span>
            <ArrowRightIcon />
          </button>
        </div>

        <div className="categories-grid">
          {POPULAR_CATEGORIES.map((category) => {
            const isSelected = activeCategory.toLowerCase() === category.matchKey.toLowerCase();
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryClick(category.matchKey)}
                className={`category-card ${isSelected ? 'category-card-active' : ''}`}
                aria-pressed={isSelected}
              >
                <div className="category-icon-wrapper">
                  {renderCategoryIcon(category.icon)}
                </div>
                <span className="category-label">{category.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedMovie(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(14, 18, 26, 0.85) 0%, rgba(14, 18, 26, 0.98) 55%), url('${selectedMovie.backdropUrl}')`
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
                  src={selectedMovie.posterUrl}
                  alt={selectedMovie.title}
                  className="modal-poster-img"
                  onError={(e) => {
                    e.currentTarget.src = selectedMovie.fallbackPosterUrl;
                  }}
                />
              </div>

              <div className="modal-info-col">
                <div className="modal-header-meta">
                  <span className="modal-type-badge">{selectedMovie.type}</span>
                  <div className="modal-rating">
                    <StarIcon className="badge-star-icon" />
                    <strong>{selectedMovie.rating.toFixed(1)}</strong>
                    <span className="modal-rating-max">/ 10</span>
                  </div>
                  <span className="modal-year">{selectedMovie.year}</span>
                  <span className="modal-duration">{selectedMovie.duration}</span>
                </div>

                <h2 className="modal-title">{selectedMovie.title}</h2>

                <div className="modal-genres">
                  {selectedMovie.categories.map((c) => (
                    <span key={c} className="genre-pill">
                      {c}
                    </span>
                  ))}
                </div>

                <p className="modal-overview">{selectedMovie.overview}</p>

                <div className="modal-credits">
                  <div className="credit-row">
                    <span className="credit-label">Sutradara / Pembuat:</span>
                    <span className="credit-value">{selectedMovie.directorOrCreator}</span>
                  </div>
                  <div className="credit-row">
                    <span className="credit-label">Pemeran Utama:</span>
                    <span className="credit-value">{selectedMovie.cast.join(', ')}</span>
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="button-pill button-pill-orange"
                    onClick={() => handleAddToPlaylist(selectedMovie)}
                  >
                    <BookmarkIcon />
                    <span>Tambah ke Playlist</span>
                  </button>
                  <button
                    type="button"
                    className="button-pill button-pill-ghost"
                    onClick={() => {
                      alert(`Memutar trailer untuk "${selectedMovie.title}"`);
                    }}
                  >
                    <PlayIcon />
                    <span>Tonton Trailer</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* System Technical Information Footer */}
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
                <strong className="spec-value">HttpOnly Cookie + Double Submit</strong>
              </div>
            </div>
            <p className="system-status-note">
              {user
                ? `Masuk sebagai ${user.username} (${user.role === 'ADMIN' ? 'Administrator' : 'User'}).`
                : 'Login untuk mengelola playlist film pribadi dan sinkronisasi rating.'}
            </p>
          </div>
        </details>
      </footer>
    </div>
  );
}
