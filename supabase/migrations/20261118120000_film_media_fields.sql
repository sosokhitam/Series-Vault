alter table public.films
  add column if not exists backdrop_url text;

alter table public.films
  add column if not exists cast_members text;
