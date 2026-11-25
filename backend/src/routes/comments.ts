import { Router } from 'express';
import { writeAudit } from '../lib/audit.js';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { idParamSchema } from '../schemas/admin.js';
import { commentListQuerySchema, reviewSchema } from '../schemas/user.js';

type CommentRow = {
  id: string;
  body: string;
  user_id: string;
  username: string;
  created_at: string;
  score: number | null;
};

type ReviewRow = {
  id: string;
  body: string;
  user_id: string;
  created_at: string;
};

type RatingAggregate = {
  average_rating: number;
  rating_count: number;
};

const REVIEW_EXISTS_MESSAGE =
  'Anda sudah mengirim review untuk film ini. Hapus review lama untuk membuat yang baru.';

async function getRatingAggregate(filmId: string) {
  const { rows } = await pool.query<RatingAggregate>(
    `select coalesce(round(avg(score)::numeric, 1), 0)::float8 as average_rating,
            count(*)::int as rating_count
     from public.ratings
     where film_id = $1`,
    [filmId]
  );

  return rows[0] ?? { average_rating: 0, rating_count: 0 };
}

export const commentsRouter = Router();

commentsRouter.get(
  '/films/:filmId/comments',
  asyncHandler(async (req, res) => {
    const parsedParams = idParamSchema.safeParse({ id: req.params.filmId });
    const parsedQuery = commentListQuerySchema.safeParse(req.query);

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedQuery.success) {
      return res.status(400).json({ error: 'Parameter tidak valid' });
    }

    const film = await pool.query<{ id: string }>('select id from public.films where id = $1', [
      parsedParams.data.id
    ]);

    if (film.rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    const { limit, offset } = parsedQuery.data;

    const { rows } = await pool.query<CommentRow>(
      `select c.id, c.body, c.user_id, u.username, c.created_at, r.score
       from public.comments c
       join public.users u on u.id = c.user_id
       left join public.ratings r on r.user_id = c.user_id and r.film_id = c.film_id
       where c.film_id = $1
       order by c.created_at desc
       limit $2 offset $3`,
      [parsedParams.data.id, limit, offset]
    );

    const total = await pool.query<{ count: number }>(
      'select count(*)::int as count from public.comments where film_id = $1',
      [parsedParams.data.id]
    );

    return res.json({
      items: rows,
      total: total.rows[0]?.count ?? 0,
      limit,
      offset
    });
  })
);

commentsRouter.get(
  '/films/:filmId/review',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsed = idParamSchema.safeParse({ id: req.params.filmId });

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const review = await pool.query<ReviewRow>(
      `select id, body, user_id, created_at
       from public.comments
       where user_id = $1 and film_id = $2`,
      [user.id, parsed.data.id]
    );

    const rating = await pool.query<{ score: number }>(
      'select score from public.ratings where user_id = $1 and film_id = $2',
      [user.id, parsed.data.id]
    );

    return res.json({
      review: review.rows[0]
        ? { ...review.rows[0], username: user.username }
        : null,
      score: rating.rows[0]?.score ?? null
    });
  })
);

commentsRouter.put(
  '/films/:filmId/review',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsedParams = idParamSchema.safeParse({ id: req.params.filmId });
    const parsedBody = reviewSchema.safeParse(req.body);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.issues[0]?.message ?? 'Review tidak valid' });
    }

    const client = await pool.connect();

    try {
      await client.query('begin');

      const film = await client.query<{ id: string }>('select id from public.films where id = $1', [
        parsedParams.data.id
      ]);

      if (film.rows.length === 0) {
        await client.query('rollback');
        return res.status(404).json({ error: 'Film tidak ditemukan' });
      }

      const existing = await client.query<{ id: string }>(
        'select id from public.comments where user_id = $1 and film_id = $2',
        [user.id, parsedParams.data.id]
      );

      if (existing.rows.length > 0) {
        await client.query('rollback');
        return res.status(409).json({ error: REVIEW_EXISTS_MESSAGE });
      }

      await client.query(
        `insert into public.ratings (user_id, film_id, score)
         values ($1, $2, $3)
         on conflict (user_id, film_id)
         do update set score = excluded.score, updated_at = now()`,
        [user.id, parsedParams.data.id, parsedBody.data.score]
      );

      const comment = await client.query<ReviewRow>(
        `insert into public.comments (user_id, film_id, body)
         values ($1, $2, $3)
         returning id, body, user_id, created_at`,
        [user.id, parsedParams.data.id, parsedBody.data.body]
      );

      await client.query('commit');

      const aggregate = await getRatingAggregate(parsedParams.data.id);

      return res.status(201).json({
        review: {
          ...comment.rows[0],
          username: user.username
        },
        score: parsedBody.data.score,
        average_rating: aggregate.average_rating,
        rating_count: aggregate.rating_count
      });
    } catch (error) {
      await client.query('rollback').catch(() => undefined);

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        return res.status(409).json({ error: REVIEW_EXISTS_MESSAGE });
      }

      throw error;
    } finally {
      client.release();
    }
  })
);

commentsRouter.delete(
  '/comments/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user;
    const parsed = idParamSchema.safeParse(req.params);

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const existing = await pool.query<{ user_id: string; film_id: string }>(
      'select user_id, film_id from public.comments where id = $1',
      [parsed.data.id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Komentar tidak ditemukan' });
    }

    const comment = existing.rows[0];

    if (!comment) {
      return res.status(404).json({ error: 'Komentar tidak ditemukan' });
    }

    if (comment.user_id !== user.id && user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Tidak dapat menghapus komentar pengguna lain' });
    }

    await pool.query('delete from public.comments where id = $1', [parsed.data.id]);

    if (comment.user_id !== user.id) {
      await writeAudit({
        actorId: user.id,
        action: 'admin.comment.delete',
        entity: 'comments',
        entityId: parsed.data.id,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { film_id: comment.film_id }
      });
    }

    return res.status(204).end();
  })
);
