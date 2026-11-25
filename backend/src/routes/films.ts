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
  poster_url: string | null;
  created_at: string;
  updated_at: string;
};

const FILM_COLUMNS = `id, kind, title, synopsis, genre, release_year, duration_minutes,
  director, poster_url, created_at, updated_at`;

export const filmsRouter = Router();

filmsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = filmListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Query tidak valid' });
    }

    const { q, sort, order, limit, offset } = parsed.data;
    const sortColumn = sort === 'title' ? 'title' : sort === 'release_year' ? 'release_year' : 'created_at';
    const sortOrder = order === 'asc' ? 'asc' : 'desc';
    const params: unknown[] = [];
    let whereClause = '';

    if (q && q.length > 0) {
      params.push(`%${q}%`);
      whereClause = `where title ilike $1`;
    }

    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;
    const listParams = [...params, limit, offset];

    const { rows } = await pool.query<FilmRow>(
      `select ${FILM_COLUMNS}
       from public.films
       ${whereClause}
       order by ${sortColumn} ${sortOrder} nulls last, id
       limit $${limitIndex} offset $${offsetIndex}`,
      listParams
    );

    const count = await pool.query<{ count: number }>(
      `select count(*)::int as count from public.films ${whereClause}`,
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
      `select ${FILM_COLUMNS} from public.films where id = $1`,
      [parsed.data.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    return res.json({ film: rows[0] });
  })
);
