import { Router } from 'express';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const { rows } = await pool.query<{
      playlists: number;
      ratings: number;
      comments: number;
    }>(
      `select
        (select count(*)::int from public.playlists where user_id = $1) as playlists,
        (select count(*)::int from public.ratings where user_id = $1) as ratings,
        (select count(*)::int from public.comments where user_id = $1) as comments`,
      [user.id]
    );

    return res.json(rows[0] ?? { playlists: 0, ratings: 0, comments: 0 });
  })
);
