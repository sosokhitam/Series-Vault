import { Router } from 'express';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { idParamSchema } from '../schemas/admin.js';
import { filmListQuerySchema } from '../schemas/film.js';

type FilmRow = {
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

const FILM_COLUMNS = `f.id, f.kind, f.title, f.synopsis, f.genre, f.release_year,
  f.duration_minutes, f.director, f.cast_members, f.poster_url, f.backdrop_url,
  f.created_at, f.updated_at`;

const FILM_SELECT = `${FILM_COLUMNS},
  coalesce(round(avg(r.score)::numeric, 1), 0)::float8 as average_rating,
  count(r.id)::int as rating_count`;

const FILM_JOIN = `from public.films f
  left join public.ratings r on r.film_id = f.id`;

export const filmsRouter = Router();

filmsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = filmListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Query tidak valid' });
    }

    const { q, sort, order, limit, offset } = parsed.data;
    const sortColumn = sort === 'title' ? 'f.title' : sort === 'release_year' ? 'f.release_year' : 'f.created_at';
    const sortOrder = order === 'asc' ? 'asc' : 'desc';
    const params: unknown[] = [];
    let whereClause = '';

    if (q && q.length > 0) {
      params.push(`%${q}%`);
      whereClause = `where f.title ilike $1`;
    }

    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;

    const { rows } = await pool.query<FilmRow>(
      `select ${FILM_SELECT}
       ${FILM_JOIN}
       ${whereClause}
       group by f.id
       order by ${sortColumn} ${sortOrder} nulls last, f.id
       limit $${limitIndex} offset $${offsetIndex}`,
      [...params, limit, offset]
    );

    const count = await pool.query<{ count: number }>(
      `select count(*)::int as count from public.films f ${whereClause}`,
      params
    );

    return res.json({
      items: rows,
      total: count.rows[0]?.count ?? 0,
      limit,
      offset
    });
  })
);

filmsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = idParamSchema.safeParse(req.params);

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const { rows } = await pool.query<FilmRow>(
      `select ${FILM_SELECT}
       ${FILM_JOIN}
       where f.id = $1
       group by f.id`,
      [parsed.data.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    return res.json({ film: rows[0] });
  })
);
