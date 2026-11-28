import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError, apiFetch } from '../lib/api';
import {
  ArrowRightIcon,
  BrandLogoIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CloseIcon,
  GamepadIcon,
  MaskIcon,
  SmileyIcon,
  StarIcon,
  TvIcon
} from '../components/Icons';
import { StarRating } from '../components/StarRating';
import { FALLBACK_BACKDROP, FALLBACK_POSTER, cssUrl } from '../lib/media';
import type { Film, PlaylistSummary, ProfileComment } from '../types';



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
  return minutes ? `${minutes} mnt` : '-';
}

function formatCommentDate(value: string) {
  return new Date(value).toLocaleString('id-ID');
}

type MyReview = {
  id: string;
  body: string;
  user_id: string;
  created_at: string;
};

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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [films, setFilms] = useState<Film[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState<Film | null>(null);
  const [myRating, setMyRating] = useState<number | null>(null);
  const [modalComments, setModalComments] = useState<ProfileComment[]>([]);
  const [modalCommentTotal, setModalCommentTotal] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalNotice, setModalNotice] = useState<string | null>(null);
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [modalPlaylists, setModalPlaylists] = useState<PlaylistSummary[]>([]);
  const [modalPlaylistId, setModalPlaylistId] = useState('');
  const [myReview, setMyReview] = useState<MyReview | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewScore, setReviewScore] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'rating' | 'year' | 'title'>('newest');
  const carouselRef = useRef<HTMLDivElement>(null);

  const searchQuery = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || '';
  const activeGenreParam = searchParams.get('genre') || '';
  const filmParam = searchParams.get('film') || '';

  const activeKind: 'ALL' | 'FILM' | 'SERIES' =
    activeCategory.toLowerCase() === 'film'
      ? 'FILM'
      : activeCategory.toLowerCase() === 'serial'
        ? 'SERIES'
        : 'ALL';

  // Support legacy ?category=<Genre> links alongside ?genre=<Genre>
  const activeGenre =
    activeGenreParam ||
    (activeCategory && activeKind === 'ALL' ? activeCategory : '');

  function closeMovieModal() {
    setSelectedMovie(null);
    if (searchParams.has('film')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('film');
      setSearchParams(nextParams, { replace: true });
    }
  }

  useEffect(() => {
    if (!filmParam) return;
    const match = films.find((item) => item.id === filmParam);
    if (match) {
      setSelectedMovie(match);
      return;
    }

    let active = true;
    apiFetch<{ film: Film }>(`/films/${filmParam}`)
      .then((data) => {
        if (active && data.film) setSelectedMovie(data.film);
      })
      .catch(() => {
        // Ignore invalid film ID in query param
      });

    return () => {
      active = false;
    };
  }, [filmParam, films]);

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

  useEffect(() => {
    const filmId = selectedMovie?.id;

    if (!filmId) return;

    let active = true;

    setMyRating(null);
    setModalComments([]);
    setModalCommentTotal(0);
    setCommentText('');
    setModalError(null);
    setModalNotice(null);
    setShowRatingForm(false);
    setShowCommentForm(false);
    setShowReviewForm(false);
    setMyReview(null);
    setReviewText('');
    setReviewScore(0);
    setModalPlaylists([]);
    setModalPlaylistId('');

    apiFetch<{ items: ProfileComment[]; total: number }>(
      `/films/${filmId}/comments?limit=10`
    )
      .then((data) => {
        if (!active) return;
        setModalComments(data.items);
        setModalCommentTotal(data.total);
      })
      .catch((reason: unknown) => {
        if (active) {
          setModalError(reason instanceof Error ? reason.message : 'Gagal memuat komentar');
        }
      });

    if (user) {
      apiFetch<{ review: MyReview | null; score: number | null }>(`/films/${filmId}/review`)
        .then((data) => {
          if (!active) return;
          setMyReview(data.review);
          setMyRating(data.score);
          setReviewScore(data.score ?? 0);
        })
        .catch(() => undefined);

      apiFetch<{ items: PlaylistSummary[] }>('/playlists')
        .then((data) => {
          if (!active) return;
          setModalPlaylists(data.items);
          setModalPlaylistId(data.items[0]?.id ?? '');
        })
        .catch(() => {
          if (active) setModalPlaylists([]);
        });
    }

    return () => {
      active = false;
    };
  }, [selectedMovie?.id, user?.id]);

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

  const availableGenres = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();

    for (const film of films) {
      if (activeKind !== 'ALL' && film.kind !== activeKind) continue;
      for (const genre of splitGenres(film.genre)) {
        const key = genre.toLowerCase();
        // Exclude 'film'/'serial' labels from genre chips since Type filter handles them
        if (key === 'film' || key === 'serial' || key === 'series') continue;
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: genre, count: 1 });
        }
      }
    }

    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );
  }, [films, activeKind]);

  const filteredMovies = useMemo(() => {
    let result = films;

    if (activeKind !== 'ALL') {
      result = result.filter((film) => film.kind === activeKind);
    }

    if (activeGenre) {
      const target = activeGenre.toLowerCase();
      result = result.filter((film) =>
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
          (film.cast_members ?? '').toLowerCase().includes(query) ||
          splitGenres(film.genre).some((genre) => genre.toLowerCase().includes(query))
      );
    }

    if (sortBy === 'rating') {
      return [...result].sort(
        (a, b) => b.average_rating - a.average_rating || b.rating_count - a.rating_count
      );
    }
    if (sortBy === 'year') {
      return [...result].sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
    }
    if (sortBy === 'title') {
      return [...result].sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [films, activeKind, activeGenre, searchQuery, sortBy]);

  function handleKindSelect(kind: 'ALL' | 'FILM' | 'SERIES') {
    const nextParams = new URLSearchParams(searchParams);
    if (kind === 'ALL') {
      if (activeKind !== 'ALL') {
        nextParams.delete('category');
      }
    } else {
      nextParams.set('category', kind === 'FILM' ? 'Film' : 'Serial');
      // Clear incompatible genre if current genre doesn't exist in selected kind
      if (activeGenre) {
        const targetGenre = activeGenre.toLowerCase();
        const hasMatch = films.some(
          (f) =>
            f.kind === kind &&
            splitGenres(f.genre).some((g) => g.toLowerCase() === targetGenre)
        );
        if (!hasMatch) {
          nextParams.delete('genre');
        }
      }
    }
    setSearchParams(nextParams);
  }

  function handleGenreSelect(genreName: string) {
    const nextParams = new URLSearchParams(searchParams);
    if (activeCategory && activeKind === 'ALL') {
      nextParams.delete('category');
    }
    if (!genreName || activeGenre.toLowerCase() === genreName.toLowerCase()) {
      nextParams.delete('genre');
    } else {
      nextParams.set('genre', genreName);
    }
    setSearchParams(nextParams);
  }

  function handleCategoryClick(matchKey: string) {
    const lower = matchKey.toLowerCase();
    if (lower === 'film') {
      handleKindSelect(activeKind === 'FILM' ? 'ALL' : 'FILM');
      return;
    }
    if (lower === 'serial') {
      handleKindSelect(activeKind === 'SERIES' ? 'ALL' : 'SERIES');
      return;
    }
    handleGenreSelect(matchKey);
  }

  function clearFilters() {
    setSortBy('newest');
    setSearchParams(new URLSearchParams());
  }

  const hasActiveFilter =
    activeKind !== 'ALL' || Boolean(activeGenre) || Boolean(searchQuery) || sortBy !== 'newest';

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

  function applyFilmRating(filmId: string, averageRating: number, ratingCount: number) {
    setFilms((current) =>
      current.map((film) =>
        film.id === filmId
          ? { ...film, average_rating: averageRating, rating_count: ratingCount }
          : film
      )
    );
    setSelectedMovie((current) =>
      current && current.id === filmId
        ? { ...current, average_rating: averageRating, rating_count: ratingCount }
        : current
    );
  }

  async function handleModalRate(score: number) {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!selectedMovie) return;
    setModalBusy(true);
    setModalError(null);
    setModalNotice(null);

    try {
      const data = await apiFetch<{
        score: number;
        average_rating: number;
        rating_count: number;
      }>(`/ratings/${selectedMovie.id}`, {
        method: 'PUT',
        body: JSON.stringify({ score })
      });
      setMyRating(data.score);
      applyFilmRating(selectedMovie.id, data.average_rating, data.rating_count);
      setShowRatingForm(false);
      setModalNotice('Rating tersimpan.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menyimpan rating');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalClearRating() {
    if (!selectedMovie) return;
    setModalBusy(true);
    setModalError(null);

    try {
      const data = await apiFetch<{
        score: number | null;
        average_rating: number;
        rating_count: number;
      }>(`/ratings/${selectedMovie.id}`, { method: 'DELETE' });
      setMyRating(data.score);
      applyFilmRating(selectedMovie.id, data.average_rating, data.rating_count);
      setShowRatingForm(false);
      setModalNotice('Rating dihapus.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menghapus rating');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      navigate('/login');
      return;
    }

    if (!selectedMovie || commentText.trim().length === 0) return;
    setModalBusy(true);
    setModalError(null);
    setModalNotice(null);

    try {
      const data = await apiFetch<{ comment: ProfileComment }>(
        `/films/${selectedMovie.id}/comments`,
        {
          method: 'POST',
          body: JSON.stringify({ body: commentText })
        }
      );
      setModalComments((current) => [data.comment, ...current]);
      setModalCommentTotal((current) => current + 1);
      setCommentText('');
      setShowCommentForm(false);
      setModalNotice('Komentar ditambahkan.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menambah komentar');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalAddToWatchlist() {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!selectedMovie || !modalPlaylistId) return;
    setModalBusy(true);
    setModalError(null);
    setModalNotice(null);

    try {
      const data = await apiFetch<{ added: boolean }>(
        `/playlists/${modalPlaylistId}/items`,
        {
          method: 'POST',
          body: JSON.stringify({ film_id: selectedMovie.id })
        }
      );
      setModalNotice(
        data.added ? 'Film ditambahkan ke watchlist.' : 'Film sudah ada di watchlist.'
      );
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menambah ke watchlist');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalSubmitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      navigate('/login');
      return;
    }

    if (!selectedMovie || reviewText.trim().length === 0) return;
    setModalBusy(true);
    setModalError(null);
    setModalNotice(null);

    try {
      const data = await apiFetch<{
        review: MyReview;
        score: number;
        average_rating: number;
        rating_count: number;
      }>(`/films/${selectedMovie.id}/review`, {
        method: 'PUT',
        body: JSON.stringify({ score: reviewScore, body: reviewText })
      });

      setMyReview(data.review);
      setMyRating(data.score);
      applyFilmRating(selectedMovie.id, data.average_rating, data.rating_count);
      setModalComments((current) => [
        { ...data.review, username: user.username, score: data.score },
        ...current.filter((comment) => comment.id !== data.review.id)
      ]);
      setModalCommentTotal((current) => current + 1);
      setReviewText('');
      setShowReviewForm(false);
      setModalNotice('Review berhasil dikirim.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal mengirim review');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalDeleteReview() {
    if (!myReview) return;

    if (!window.confirm('Hapus review Anda? Setelah dihapus, Anda dapat membuat review baru.')) {
      return;
    }

    setModalBusy(true);
    setModalError(null);

    try {
      await apiFetch(`/comments/${myReview.id}`, { method: 'DELETE' });
      setModalComments((current) => current.filter((comment) => comment.id !== myReview.id));
      setModalCommentTotal((current) => Math.max(0, current - 1));
      setMyReview(null);
      setReviewScore(myRating ?? 0);
      setReviewText('');
      setModalNotice('Review dihapus. Anda dapat membuat review baru.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menghapus review');
    } finally {
      setModalBusy(false);
    }
  }

  async function handleModalDeleteComment(comment: ProfileComment) {
    if (!window.confirm('Hapus komentar ini?')) return;
    setModalError(null);

    try {
      await apiFetch(`/comments/${comment.id}`, { method: 'DELETE' });
      setModalComments((current) => current.filter((item) => item.id !== comment.id));
      setModalCommentTotal((current) => Math.max(0, current - 1));

      if (myReview?.id === comment.id) {
        setMyReview(null);
        setReviewScore(myRating ?? 0);
      }

      setModalNotice('Komentar dihapus.');
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 401) {
        setModalError('Sesi berakhir. Silakan login ulang.');
        navigate('/login');
        return;
      }

      setModalError(reason instanceof Error ? reason.message : 'Gagal menghapus komentar');
    }
  }

  const visibleComments = modalComments.filter((comment) => comment.id !== myReview?.id);
  const heroGenres = activeFilm ? splitGenres(activeFilm.genre) : [];
  const heroTitleWords = activeFilm ? activeFilm.title.split(' ') : [];
  const heroLastWord = heroTitleWords.length > 0 ? heroTitleWords[heroTitleWords.length - 1] : '';
  const heroTitlePrefix = heroTitleWords.slice(0, -1).join(' ');
  const heroBackdrop = activeFilm?.backdrop_url || activeFilm?.poster_url || '/auth-action-bg.jpg';

  return (
    <div className="home-container">
      <section className="hero-section hero-section--v2">
        <img
          key={heroBackdrop}
          src={heroBackdrop}
          alt=""
          aria-hidden="true"
          className="hero-backdrop-img"
          referrerPolicy="no-referrer"
          onError={(event) => {
            const fallback = activeFilm?.poster_url && event.currentTarget.src !== activeFilm.poster_url
              ? activeFilm.poster_url
              : '/auth-action-bg.jpg';
            if (event.currentTarget.src !== fallback && !event.currentTarget.dataset.fbDone) {
              event.currentTarget.dataset.fbDone = '1';
              event.currentTarget.src = fallback;
            }
          }}
        />
        <div className="hero-backdrop-scrim" aria-hidden="true" />

        <div className="hero-inner">
          <div className="hero-main-row">
            <div className="hero-content">
              <div className="hero-eyebrow">
                <span className="hero-eyebrow-text">
                  {activeFilm
                    ? `${kindLabel(activeFilm.kind).toUpperCase()} | ${heroGenres.slice(0, 2).join(' | ') || 'KATALOG'}`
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

              {activeFilm ? (
                <div className="hero-meta-row">
                  <span className="hero-meta-chip hero-meta-chip--rating">
                    <StarIcon width={13} height={13} />
                    {activeFilm.average_rating.toFixed(1)}
                  </span>
                  {activeFilm.release_year ? (
                    <span className="hero-meta-chip">{activeFilm.release_year}</span>
                  ) : null}
                  {activeFilm.duration_minutes ? (
                    <span className="hero-meta-chip">{formatDuration(activeFilm.duration_minutes)}</span>
                  ) : null}
                </div>
              ) : null}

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

            {activeFilm ? (
              <div className="hero-visual-col">
                <button
                  type="button"
                  className="hero-poster-showcase"
                  onClick={() => setSelectedMovie(activeFilm)}
                  aria-label={`Buka detail ${activeFilm.title}`}
                >
                  <img
                    src={activeFilm.poster_url || FALLBACK_POSTER}
                    alt={activeFilm.title}
                    className="hero-poster-showcase-img"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />
                  <span className="hero-poster-showcase-badge">
                    <StarIcon width={12} height={12} />
                    {activeFilm.average_rating.toFixed(1)}
                  </span>
                </button>
              </div>
            ) : null}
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

      {/* ── Combined Filter Bar: Type + Dynamic Genre Chips + Sort ── */}
      <section className="home-filter-bar" aria-label="Filter dan urutkan katalog">
        <div className="home-filter-top">
          <div className="home-type-pills" role="group" aria-label="Filter tipe tontonan">
            <button
              type="button"
              className={`home-type-pill ${activeKind === 'ALL' ? 'active' : ''}`}
              onClick={() => handleKindSelect('ALL')}
            >
              Semua
            </button>
            <button
              type="button"
              className={`home-type-pill ${activeKind === 'FILM' ? 'active' : ''}`}
              onClick={() => handleKindSelect('FILM')}
            >
              Film
            </button>
            <button
              type="button"
              className={`home-type-pill ${activeKind === 'SERIES' ? 'active' : ''}`}
              onClick={() => handleKindSelect('SERIES')}
            >
              Serial
            </button>
          </div>

          <div className="home-filter-controls">
            <span className="home-filter-count">
              {filteredMovies.length} judul
            </span>
            <select
              className="home-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'rating' | 'year' | 'title')}
              aria-label="Urutkan katalog"
            >
              <option value="newest">Terbaru</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="year">Tahun Rilis</option>
              <option value="title">Judul A–Z</option>
            </select>
            {hasActiveFilter ? (
              <button type="button" onClick={clearFilters} className="clear-filter-btn">
                Reset
              </button>
            ) : null}
          </div>
        </div>

        {availableGenres.length > 0 ? (
          <div className="home-genre-chips" role="group" aria-label="Filter genre">
            <button
              type="button"
              className={`home-genre-chip ${!activeGenre ? 'active' : ''}`}
              onClick={() => handleGenreSelect('')}
            >
              Semua Genre
            </button>
            {availableGenres.map((genre) => (
              <button
                key={genre.label}
                type="button"
                className={`home-genre-chip ${
                  activeGenre.toLowerCase() === genre.label.toLowerCase() ? 'active' : ''
                }`}
                onClick={() => handleGenreSelect(genre.label)}
              >
                <span>{genre.label}</span>
                <span className="home-genre-chip-count">{genre.count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section id="rekomendasi" className="movie-section">
        <div className="section-header">
          <div className="section-title-box">
            <span className="section-accent-bar" />
            <h2 className="section-title">
              {hasActiveFilter ? 'Hasil Filter Katalog' : 'Katalog Terbaru'}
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
            const lower = category.matchKey.toLowerCase();
            const isSelected =
              (lower === 'film' && activeKind === 'FILM') ||
              (lower === 'serial' && activeKind === 'SERIES') ||
              (lower !== 'film' && lower !== 'serial' && activeGenre.toLowerCase() === lower);

            const matchCount = films.filter((film) =>
              lower === 'film'
                ? film.kind === 'FILM'
                : lower === 'serial'
                  ? film.kind === 'SERIES'
                  : splitGenres(film.genre).some((g) => g.toLowerCase() === lower)
            ).length;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryClick(category.matchKey)}
                className={`category-card ${isSelected ? 'category-card-active' : ''}`}
                aria-pressed={isSelected}
              >
                <div className="category-icon-wrapper">{renderCategoryIcon(category.icon)}</div>
                <div className="category-text-wrap">
                  <span className="category-label">{category.name}</span>
                  <span className="category-count">{matchCount} judul</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedMovie ? (
        <div
          className="modal-backdrop"
          onClick={closeMovieModal}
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
              onClick={closeMovieModal}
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

                <div className="modal-watchlist-inline">
                  <div className="modal-interactions-head">
                    <h3>Simpan ke Watchlist</h3>
                  </div>

                  {user ? (
                    modalPlaylists.length > 0 ? (
                      <div className="modal-watchlist-form">
                        <select
                          value={modalPlaylistId}
                          onChange={(event) => setModalPlaylistId(event.target.value)}
                          aria-label="Pilih watchlist"
                        >
                          {modalPlaylists.map((playlist) => (
                            <option key={playlist.id} value={playlist.id}>
                              {playlist.name} ({playlist.item_count})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="button button-primary button-sm"
                          onClick={() => void handleModalAddToWatchlist()}
                          disabled={!modalPlaylistId || modalBusy}
                        >
                          Tambah
                        </button>
                      </div>
                    ) : (
                      <p className="muted">
                        Belum punya watchlist.{' '}
                        <Link to="/watchlist" className="text-link">
                          Buat watchlist
                        </Link>
                      </p>
                    )
                  ) : (
                    <p className="muted">
                      <Link to="/login" className="text-link">
                        Login
                      </Link>{' '}
                      untuk menyimpan ke watchlist.
                    </p>
                  )}
                </div>

                <p className="muted">
                  Ini katalog metadata. SeriesVault tidak menyediakan streaming atau tautan
                  menonton.
                </p>

                </div>

                <div className="modal-interactions">
                  <div className="modal-interactions-head">
                    <h3>Rating &amp; Komentar</h3>
                    <span className="muted">{modalCommentTotal} komentar</span>
                  </div>

                  {user ? (
                    <>
                      {myReview ? (
                        <div className="modal-review-status">
                          <div className="review-head">
                            <strong>{user.username}</strong>
                            <div className="review-meta">
                              <StarRating score={myRating} />
                              <span className="comment-date">
                                {formatCommentDate(myReview.created_at)}
                              </span>
                            </div>
                          </div>
                          <p className="comment-body">{myReview.body}</p>
                          <button
                            type="button"
                            className="text-button danger"
                            onClick={() => void handleModalDeleteReview()}
                            disabled={modalBusy}
                          >
                            Hapus review
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="modal-rating-status">
                            <span className="muted">
                              {myRating === null
                                ? 'Anda belum memberi review'
                                : `Rating Anda: ${myRating}/5`}
                            </span>
                          </div>

                          <div className="modal-interaction-buttons">
                            <button
                              type="button"
                              className={
                                showReviewForm
                                  ? 'button button-ghost button-sm'
                                  : 'button button-primary button-sm'
                              }
                              onClick={() => {
                                if (!showReviewForm) {
                                  setReviewScore(myRating ?? 0);
                                  setReviewText('');
                                }
                                setShowReviewForm((current) => !current);
                              }}
                              disabled={modalBusy}
                            >
                              {showReviewForm ? 'Batal review' : 'Beri Review'}
                            </button>
                          </div>

                          {showReviewForm ? (
                            <form className="modal-comment-form" onSubmit={handleModalSubmitReview}>
                              <div className="rating-stars">
                                {[1, 2, 3, 4, 5].map((score) => (
                                  <button
                                    key={score}
                                    type="button"
                                    className={
                                      score <= reviewScore ? 'star-button active' : 'star-button'
                                    }
                                    onClick={() => setReviewScore(score)}
                                    disabled={modalBusy}
                                    aria-label={`Beri ${score} bintang`}
                                  >
                                    <StarIcon />
                                  </button>
                                ))}
                              </div>

                              <textarea
                                value={reviewText}
                                onChange={(event) => setReviewText(event.target.value)}
                                rows={3}
                                maxLength={2000}
                                placeholder="Tulis review Anda..."
                                required
                              />

                              <div className="modal-interaction-buttons">
                                <button
                                  type="submit"
                                  className="button button-primary button-sm"
                                  disabled={modalBusy || reviewScore < 1 || reviewText.trim().length === 0}
                                >
                                  Kirim Review
                                </button>
                                <button
                                  type="button"
                                  className="button button-ghost button-sm"
                                  onClick={() => setShowReviewForm(false)}
                                  disabled={modalBusy}
                                >
                                  Batal
                                </button>
                              </div>
                            </form>
                          ) : null}
                        </>
                      )}

                    </>
                  ) : (
                    <p className="muted">
                      <Link to="/login" className="text-link">
                        Login
                      </Link>{' '}
                      untuk memberi rating dan komentar.
                    </p>
                  )}

                  {modalNotice ? <p className="alert alert-success">{modalNotice}</p> : null}
                  {modalError ? <p className="alert alert-error">{modalError}</p> : null}

                  {visibleComments.length === 0 ? (
                    <p className="muted">Belum ada review dari user lain.</p>
                  ) : (
                    <div className="modal-comment-list">
                      {visibleComments.map((comment) => {
                        const canDelete =
                          user && (comment.user_id === user.id || user.role === 'ADMIN');

                        return (
                          <article key={comment.id} className="modal-comment">
                            <div className="comment-head">
                              <strong>{comment.username}</strong>
                              <div className="review-meta">
                                <StarRating score={comment.score} />
                                <span className="comment-date">
                                  {formatCommentDate(comment.created_at)}
                                </span>
                              </div>
                            </div>
                            <p className="comment-body">{comment.body}</p>
                            {canDelete ? (
                              <button
                                type="button"
                                className="text-button danger"
                                onClick={() => void handleModalDeleteComment(comment)}
                              >
                                Hapus
                              </button>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  )}

                </div>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="home-system-footer">
        <div className="home-footer-card">
          <div className="home-footer-grid">
            {/* Brand & Description */}
            <div className="home-footer-brand-col">
              <Link to="/" className="brand home-footer-brand" onClick={clearFilters}>
                <BrandLogoIcon className="brand-logo-svg" />
                <span className="brand-name">
                  Series<span className="brand-name-accent">Vault</span>
                </span>
              </Link>
              <p className="home-footer-tagline">
                Katalog film dan serial terkurasi untuk menyusun watchlist pribadi, memberi rating,
                serta berbagi ulasan tontonan favoritmu.
              </p>
              <div className="home-footer-pill-row">
                <span className="home-footer-stat-pill">
                  <span className="system-indicator-dot" aria-hidden="true" />
                  {films.length} Judul di Katalog
                </span>
              </div>
            </div>

            {/* Quick Navigation */}
            <div className="home-footer-col">
              <h3 className="home-footer-heading">Eksplorasi</h3>
              <ul className="home-footer-links">
                <li>
                  <button type="button" onClick={clearFilters}>Semua Katalog</button>
                </li>
                <li>
                  <button type="button" onClick={() => handleKindSelect('FILM')}>Film</button>
                </li>
                <li>
                  <button type="button" onClick={() => handleKindSelect('SERIES')}>Serial</button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy('rating');
                      document.getElementById('rekomendasi')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Rating Tertinggi
                  </button>
                </li>
              </ul>
            </div>

            {/* Popular Genres */}
            <div className="home-footer-col">
              <h3 className="home-footer-heading">Genre Populer</h3>
              <ul className="home-footer-links">
                {availableGenres.slice(0, 4).map((genre) => (
                  <li key={genre.label}>
                    <button type="button" onClick={() => handleGenreSelect(genre.label)}>
                      {genre.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account & Security */}
            <div className="home-footer-col">
              <h3 className="home-footer-heading">Status &amp; Keamanan</h3>
              <p className="home-footer-status">
                {user
                  ? `Masuk sebagai ${user.username} (${user.role === 'ADMIN' ? 'Administrator' : 'User'}).`
                  : 'Masuk untuk menyimpan watchlist pribadi dan memberi rating.'}
              </p>
              <details className="system-details-accordion">
                <summary className="system-details-summary">
                  <span className="system-indicator-dot" />
                  <span>Spesifikasi Sistem</span>
                  <span className="system-details-arrow">▾</span>
                </summary>
                <div className="system-details-content">
                  <div className="system-spec-grid system-spec-grid--compact">
                    <div className="spec-item">
                      <span className="spec-label">Akses</span>
                      <strong className="spec-value">RBAC Admin &amp; User</strong>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Database</span>
                      <strong className="spec-value">PostgreSQL</strong>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Password</span>
                      <strong className="spec-value">bcrypt cost 12</strong>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Proteksi</span>
                      <strong className="spec-value">HttpOnly + CSRF</strong>
                    </div>
                  </div>
                </div>
              </details>
            </div>
          </div>

          <div className="home-footer-bottom">
            <span>© {new Date().getFullYear()} SeriesVault · Katalog Metadata Film &amp; Serial</span>
            <span>Tanpa streaming · Fokus katalog &amp; watchlist pribadi</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
