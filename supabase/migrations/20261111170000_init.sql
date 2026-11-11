create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

create table public.series (
  id uuid primary key default gen_random_uuid(),
  tvmaze_id bigint unique,
  title text not null,
  summary text,
  image_url text,
  status text,
  premiered date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.series_genres (
  series_id uuid not null references public.series(id) on delete cascade,
  genre_id uuid not null references public.genres(id) on delete cascade,
  primary key (series_id, genre_id)
);

create table public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  series_id uuid not null references public.series(id) on delete cascade,
  status text not null default 'want_to_watch' check (status in ('want_to_watch', 'watched')),
  rating smallint check (rating between 1 and 5),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, series_id)
);

create index watchlist_user_idx on public.watchlist (user_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  ip text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_at_idx on public.audit_log (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger series_set_updated_at
before update on public.series
for each row execute function public.set_updated_at();

create trigger watchlist_set_updated_at
before update on public.watchlist
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_username text;
begin
  desired_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  insert into public.profiles (id, username)
  values (new.id, desired_username)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.series enable row level security;
alter table public.genres enable row level security;
alter table public.series_genres enable row level security;
alter table public.watchlist enable row level security;
alter table public.audit_log enable row level security;

create policy profiles_select_own
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy profiles_select_admin
on public.profiles for select
to authenticated
using (public.is_admin());

create policy profiles_update_own
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant update (username) on public.profiles to authenticated;

create policy series_public_read
on public.series for select
to anon, authenticated
using (true);

create policy series_admin_write
on public.series for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy genres_public_read
on public.genres for select
to anon, authenticated
using (true);

create policy genres_admin_write
on public.genres for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy series_genres_public_read
on public.series_genres for select
to anon, authenticated
using (true);

create policy series_genres_admin_write
on public.series_genres for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy watchlist_own_all
on public.watchlist for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy watchlist_admin_read
on public.watchlist for select
to authenticated
using (public.is_admin());

revoke all on public.watchlist from anon;

create policy audit_log_admin_read
on public.audit_log for select
to authenticated
using (public.is_admin());

revoke all on public.audit_log from anon;
revoke insert, update, delete on public.audit_log from authenticated;

grant usage on schema public to anon, authenticated, service_role;

grant select on public.series, public.genres, public.series_genres to anon, authenticated;
grant insert, update, delete on public.series, public.genres, public.series_genres to authenticated;

grant select on public.profiles to authenticated;

grant select, insert, update, delete on public.watchlist to authenticated;

grant select on public.audit_log to authenticated;

grant all on table
  public.profiles,
  public.series,
  public.genres,
  public.series_genres,
  public.watchlist,
  public.audit_log
to service_role;

grant usage, select on all sequences in schema public to service_role;
grant execute on function public.is_admin() to service_role;
