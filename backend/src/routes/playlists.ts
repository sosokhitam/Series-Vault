import { Router } from 'express';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { idParamSchema } from '../schemas/admin.js';
import {
  playlistCreateSchema,
  playlistItemSchema,
  playlistUpdateSchema
} from '../schemas/user.js';

type PlaylistRow = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

type PlaylistSummary = PlaylistRow & {
  item_count: number;
  film_count: number;
  series_count: number;
  preview_posters: string[];
  total_duration_minutes: number;
  last_added_at: string | null;
};

type PlaylistFilm = {
  id: string;
  kind: 'FILM' | 'SERIES';
  title: string;
  genre: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  average_rating: number;
  rating_count: number;
  added_at: string | null;
};

export const playlistsRouter = Router();

playlistsRouter.use(requireAuth);

async function findPlaylist(id: string) {
  const { rows } = await pool.query<PlaylistRow>(
    'select id, user_id, name, description, created_at, updated_at from public.playlists where id = $1',
    [id]
  );

  return rows[0] ?? null;
}

playlistsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const { rows } = await pool.query<PlaylistSummary>(
      `select p.id, p.user_id, p.name, p.description, p.created_at, p.updated_at,
              count(pi.film_id)::int as item_count,
              count(f.id) filter (where f.kind = 'FILM')::int as film_count,
              count(f.id) filter (where f.kind = 'SERIES')::int as series_count,
              coalesce(
                (array_agg(f.poster_url order by pi.added_at desc) filter (where f.poster_url is not null))[1:4],
                '{}'::text[]
              ) as preview_posters,
              coalesce(sum(coalesce(f.duration_minutes, 0)), 0)::int as total_duration_minutes,
              max(pi.added_at)::text as last_added_at
       from public.playlists p
       left join public.playlist_items pi on pi.playlist_id = p.id
       left join public.films f on f.id = pi.film_id
       where p.user_id = $1
       group by p.id
       order by p.updated_at desc`,
      [user.id]
    );

    return res.json({ items: rows });
  })
);

playlistsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsed = playlistCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    try {
      const { rows } = await pool.query<PlaylistRow>(
        `insert into public.playlists (user_id, name, description)
         values ($1, $2, $3)
         returning id, user_id, name, description, created_at, updated_at`,
        [user.id, parsed.data.name, parsed.data.description ?? null]
      );

      return res.status(201).json({ playlist: rows[0] });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return res.status(409).json({ error: 'Nama watchlist sudah dipakai' });
      }

      throw error;
    }
  })
);

playlistsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsed = idParamSchema.safeParse(req.params);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const playlist = await findPlaylist(parsed.data.id);

    if (!playlist) {
      return res.status(404).json({ error: 'Watchlist tidak ditemukan' });
    }

    if (playlist.user_id !== user.id) {
      return res.status(403).json({ error: 'Tidak dapat mengakses watchlist pengguna lain' });
    }

    const { rows } = await pool.query<PlaylistFilm>(
      `select f.id, f.kind, f.title, f.genre, f.release_year, f.duration_minutes,
              f.poster_url, f.backdrop_url, pi.added_at::text as added_at,
              coalesce(round(avg(r.score)::numeric, 1), 0)::float8 as average_rating,
              count(r.id)::int as rating_count
       from public.playlist_items pi
       join public.films f on f.id = pi.film_id
       left join public.ratings r on r.film_id = f.id
       where pi.playlist_id = $1
       group by f.id, pi.added_at
       order by pi.added_at desc`,
      [playlist.id]
    );

    return res.json({ playlist, items: rows });
  })
);

playlistsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsedParams = idParamSchema.safeParse(req.params);
    const parsedBody = playlistUpdateSchema.safeParse(req.body);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const playlist = await findPlaylist(parsedParams.data.id);

    if (!playlist) {
      return res.status(404).json({ error: 'Watchlist tidak ditemukan' });
    }

    if (playlist.user_id !== user.id) {
      return res.status(403).json({ error: 'Tidak dapat mengubah watchlist pengguna lain' });
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (parsedBody.data.name !== undefined) {
      values.push(parsedBody.data.name);
      updates.push(`name = $${values.length}`);
    }

    if (parsedBody.data.description !== undefined) {
      values.push(parsedBody.data.description);
      updates.push(`description = $${values.length}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan dikirim' });
    }

    values.push(playlist.id);

    try {
      const { rows } = await pool.query<PlaylistRow>(
        `update public.playlists
         set ${updates.join(', ')}, updated_at = now()
         where id = $${values.length}
         returning id, user_id, name, description, created_at, updated_at`,
        values
      );

      return res.json({ playlist: rows[0] });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return res.status(409).json({ error: 'Nama watchlist sudah dipakai' });
      }

      throw error;
    }
  })
);

playlistsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsed = idParamSchema.safeParse(req.params);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const playlist = await findPlaylist(parsed.data.id);

    if (!playlist) {
      return res.status(404).json({ error: 'Watchlist tidak ditemukan' });
    }

    if (playlist.user_id !== user.id) {
      return res.status(403).json({ error: 'Tidak dapat menghapus watchlist pengguna lain' });
    }

    await pool.query('delete from public.playlists where id = $1', [playlist.id]);
    return res.status(204).end();
  })
);

playlistsRouter.post(
  '/:id/items',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsedParams = idParamSchema.safeParse(req.params);
    const parsedBody = playlistItemSchema.safeParse(req.body);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: 'Film tidak valid' });
    }

    const playlist = await findPlaylist(parsedParams.data.id);

    if (!playlist) {
      return res.status(404).json({ error: 'Watchlist tidak ditemukan' });
    }

    if (playlist.user_id !== user.id) {
      return res.status(403).json({ error: 'Tidak dapat mengubah watchlist pengguna lain' });
    }

    const film = await pool.query<{ id: string }>('select id from public.films where id = $1', [
      parsedBody.data.film_id
    ]);

    if (film.rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    const inserted = await pool.query(
      `insert into public.playlist_items (playlist_id, film_id)
       values ($1, $2)
       on conflict do nothing
       returning film_id`,
      [playlist.id, parsedBody.data.film_id]
    );

    await pool.query('update public.playlists set updated_at = now() where id = $1', [playlist.id]);

    return res
      .status((inserted.rowCount ?? 0) > 0 ? 201 : 200)
      .json({ added: (inserted.rowCount ?? 0) > 0 });
  })
);

playlistsRouter.delete(
  '/:id/items/:filmId',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsedParams = idParamSchema.safeParse(req.params);
    const filmParsed = idParamSchema.safeParse({ id: req.params.filmId });

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsedParams.success || !filmParsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const playlist = await findPlaylist(parsedParams.data.id);

    if (!playlist) {
      return res.status(404).json({ error: 'Watchlist tidak ditemukan' });
    }

    if (playlist.user_id !== user.id) {
      return res.status(403).json({ error: 'Tidak dapat mengubah watchlist pengguna lain' });
    }

    await pool.query(
      'delete from public.playlist_items where playlist_id = $1 and film_id = $2',
      [playlist.id, filmParsed.data.id]
    );

    await pool.query('update public.playlists set updated_at = now() where id = $1', [playlist.id]);

    return res.status(204).end();
  })
);
