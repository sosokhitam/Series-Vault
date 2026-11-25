import { Router } from 'express';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { idParamSchema } from '../schemas/admin.js';
import { ratingSchema } from '../schemas/user.js';

type RatingAggregate = {
  average_rating: number;
  rating_count: number;
};

export const ratingsRouter = Router();

ratingsRouter.use(requireAuth);

ratingsRouter.get(
  '/mine/:filmId',
  asyncHandler(async (req, res) => {
    const parsed = idParamSchema.safeParse({ id: req.params.filmId });

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const { rows } = await pool.query<{ score: number }>(
      'select score from public.ratings where user_id = $1 and film_id = $2',
      [req.user?.id, parsed.data.id]
    );

    return res.json({ score: rows[0]?.score ?? null });
  })
);

ratingsRouter.put(
  '/:filmId',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsedParams = idParamSchema.safeParse({ id: req.params.filmId });
    const parsedBody = ratingSchema.safeParse(req.body);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.issues[0]?.message ?? 'Rating tidak valid' });
    }

    const film = await pool.query<{ id: string }>('select id from public.films where id = $1', [
      parsedParams.data.id
    ]);

    if (film.rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    await pool.query(
      `insert into public.ratings (user_id, film_id, score)
       values ($1, $2, $3)
       on conflict (user_id, film_id)
       do update set score = excluded.score, updated_at = now()`,
      [user.id, parsedParams.data.id, parsedBody.data.score]
    );

    const aggregate = await pool.query<RatingAggregate>(
      `select coalesce(round(avg(score)::numeric, 1), 0)::float8 as average_rating,
              count(*)::int as rating_count
       from public.ratings
       where film_id = $1`,
      [parsedParams.data.id]
    );

    return res.json({
      score: parsedBody.data.score,
      average_rating: aggregate.rows[0]?.average_rating ?? 0,
      rating_count: aggregate.rows[0]?.rating_count ?? 0
    });
  })
);

ratingsRouter.delete(
  '/:filmId',
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsed = idParamSchema.safeParse({ id: req.params.filmId });

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    await pool.query('delete from public.ratings where user_id = $1 and film_id = $2', [
      user.id,
      parsed.data.id
    ]);

    const aggregate = await pool.query<RatingAggregate>(
      `select coalesce(round(avg(score)::numeric, 1), 0)::float8 as average_rating,
              count(*)::int as rating_count
       from public.ratings
       where film_id = $1`,
      [parsed.data.id]
    );

    return res.json({
      score: null,
      average_rating: aggregate.rows[0]?.average_rating ?? 0,
      rating_count: aggregate.rows[0]?.rating_count ?? 0
    });
  })
);
