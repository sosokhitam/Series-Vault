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
  created_at: string;
  updated_at: string;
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
};
