export type Role = 'USER' | 'ADMIN';

export type User = {
  id: string;
  username: string;
  role: Role;
};

export type AuthResponse = {
  user: User;
  csrfToken: string;
};

export type Film = {
  id: string;
  kind: 'FILM' | 'SERIES';
  title: string;
  synopsis: string | null;
  genre: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  director: string | null;
  cast_members: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  average_rating: number;
  rating_count: number;
  created_at: string;
  updated_at: string;
};

export type AdminUser = {
  id: string;
  username: string;
  role: Role;
  is_active: boolean;
  created_at: string;
};

export type UserComment = {
  id: string;
  body: string;
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  release_year: number | null;
  poster_url: string | null;
  score: number | null;
  created_at: string;
};

export type AdminComment = {
  id: string;
  body: string;
  user_id: string;
  username: string;
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  release_year: number | null;
  score: number | null;
  created_at: string;
};

export type AuditLog = {
  id: string;
  action: string;
  entity: string | null;
  entity_id: string | null;
  ip: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor: string | null;
};

export type AdminStats = {
  films: number;
  users: number;
  comments: number;
  audit_logs: number;
};

export type PlaylistSummary = {
  id: string;
  name: string;
  description: string | null;
  item_count: number;
  film_count?: number;
  series_count?: number;
  preview_posters?: string[];
  total_duration_minutes?: number;
  last_added_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type WatchlistItem = Pick<
  Film,
  | 'id'
  | 'kind'
  | 'title'
  | 'genre'
  | 'release_year'
  | 'duration_minutes'
  | 'poster_url'
  | 'backdrop_url'
  | 'average_rating'
  | 'rating_count'
> & {
  added_at: string | null;
};

export type ProfileComment = {
  id: string;
  body: string;
  user_id: string;
  username: string;
  created_at: string;
  score: number | null;
};

export type UserStats = {
  playlists: number;
  ratings: number;
  comments: number;
  saved_films?: number;
  total_duration_minutes?: number;
  average_score?: number;
};

export type UserReviewActivity = {
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  poster_url: string | null;
  release_year: number | null;
  score: number | null;
  comment_body: string | null;
  activity_at: string;
};

export type GenreStat = {
  name: string;
  count: number;
  percent: number;
};

export type UserActivity = {
  recent_reviews: UserReviewActivity[];
  top_genres: GenreStat[];
};
