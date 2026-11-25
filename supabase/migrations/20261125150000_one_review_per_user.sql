delete from public.comments c
using public.comments d
where c.user_id = d.user_id
  and c.film_id = d.film_id
  and (c.created_at < d.created_at or (c.created_at = d.created_at and c.id < d.id));

create unique index if not exists comments_user_film_unique
  on public.comments (user_id, film_id);
