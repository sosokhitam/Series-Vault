create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role text not null default 'USER' check (role in ('USER', 'ADMIN')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

create table public.films (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'FILM' check (kind in ('FILM', 'SERIES')),
  title text not null,
  synopsis text,
  genre text,
  release_year integer check (release_year between 1888 and 2100),
  duration_minutes integer check (duration_minutes between 1 and 1000),
  director text,
  poster_url text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.playlist_items (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  film_id uuid not null references public.films(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (playlist_id, film_id)
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  film_id uuid not null references public.films(id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, film_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  film_id uuid not null references public.films(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.users(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  ip text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.session (
  sid varchar not null collate "default" primary key,
  sess json not null,
  expire timestamp(6) not null
);

create index films_title_idx on public.films (title);
create index playlists_user_idx on public.playlists (user_id);
create index ratings_film_idx on public.ratings (film_id);
create index comments_film_idx on public.comments (film_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index session_expire_idx on public.session (expire);

create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

create trigger films_set_updated_at
before update on public.films
for each row execute function public.set_updated_at();

create trigger playlists_set_updated_at
before update on public.playlists
for each row execute function public.set_updated_at();

create trigger ratings_set_updated_at
before update on public.ratings
for each row execute function public.set_updated_at();

create trigger comments_set_updated_at
before update on public.comments
for each row execute function public.set_updated_at();

alter table public.users enable row level security;
alter table public.films enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;
alter table public.audit_logs enable row level security;
alter table public.session enable row level security;

revoke all on public.users from anon, authenticated;
revoke all on public.films from anon, authenticated;
revoke all on public.playlists from anon, authenticated;
revoke all on public.playlist_items from anon, authenticated;
revoke all on public.ratings from anon, authenticated;
revoke all on public.comments from anon, authenticated;
revoke all on public.audit_logs from anon, authenticated;
revoke all on public.session from anon, authenticated;
