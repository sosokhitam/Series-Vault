create extension if not exists pg_trgm;

create index if not exists films_title_trgm_idx
  on public.films using gin (lower(title) gin_trgm_ops);

create index if not exists films_genre_trgm_idx
  on public.films using gin (lower(genre) gin_trgm_ops);
