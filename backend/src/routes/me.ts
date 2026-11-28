import { Router } from 'express';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAuth } from '../middleware/auth.js';
import { myCommentListQuerySchema } from '../schemas/user.js';

type UserStatsRow = {
  playlists: number;
  ratings: number;
  comments: number;
  saved_films: number;
  total_duration_minutes: number;
  average_score: number;
};

type UserCommentRow = {
  id: string;
  body: string;
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  release_year: number | null;
  poster_url: string | null;
  score: number | null;
  created_at: string;
};

type UserReviewActivityRow = {
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  poster_url: string | null;
  release_year: number | null;
  score: number | null;
  comment_body: string | null;
  activity_at: string;
};

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const { rows } = await pool.query<UserStatsRow>(
      `select
        (select count(*)::int from public.playlists where user_id = $1) as playlists,
        (select count(*)::int from public.ratings where user_id = $1) as ratings,
        (select count(*)::int from public.comments where user_id = $1) as comments,
        (select count(distinct pi.film_id)::int
         from public.playlist_items pi
         join public.playlists p on p.id = pi.playlist_id
         where p.user_id = $1) as saved_films,
        (select coalesce(sum(f.duration_minutes), 0)::int
         from (
           select distinct pi.film_id
           from public.playlist_items pi
           join public.playlists p on p.id = pi.playlist_id
           where p.user_id = $1
         ) saved
         join public.films f on f.id = saved.film_id) as total_duration_minutes,
        (select coalesce(round(avg(score)::numeric, 1), 0)::float8
         from public.ratings
         where user_id = $1) as average_score`,
      [user.id]
    );

    return res.json(
      rows[0] ?? {
        playlists: 0,
        ratings: 0,
        comments: 0,
        saved_films: 0,
        total_duration_minutes: 0,
        average_score: 0
      }
    );
  })
);

meRouter.get(
  '/comments',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsed = myCommentListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Query tidak valid' });
    }

    const { q, limit, offset } = parsed.data;
    const conditions = ['c.user_id = $1'];
    const params: unknown[] = [user.id];

    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(f.title ilike $${params.length} or c.body ilike $${params.length})`);
    }

    const whereClause = `where ${conditions.join(' and ')}`;
    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;

    const { rows } = await pool.query<UserCommentRow>(
      `select c.id, c.body, c.film_id, f.title as film_title, f.kind as film_kind,
              f.release_year, f.poster_url, r.score, c.created_at
       from public.comments c
       join public.films f on f.id = c.film_id
       left join public.ratings r on r.user_id = c.user_id and r.film_id = c.film_id
       ${whereClause}
       order by c.created_at desc
       limit $${limitIndex} offset $${offsetIndex}`,
      [...params, limit, offset]
    );

    const count = await pool.query<{ count: number }>(
      `select count(*)::int as count
       from public.comments c
       join public.films f on f.id = c.film_id
       ${whereClause}`,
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

meRouter.get(
  '/activity',
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const [reviewsResult, genresResult] = await Promise.all([
      pool.query<UserReviewActivityRow>(
        `select
          f.id as film_id,
          f.title as film_title,
          f.kind as film_kind,
          f.poster_url,
          f.release_year,
          r.score,
          c.body as comment_body,
          greatest(coalesce(r.updated_at, '-infinity'::timestamptz), coalesce(c.created_at, '-infinity'::timestamptz)) as activity_at
         from public.films f
         left join public.ratings r on r.film_id = f.id and r.user_id = $1
         left join public.comments c on c.film_id = f.id and c.user_id = $1
         where r.id is not null or c.id is not null
         order by activity_at desc
         limit 6`,
        [user.id]
      ),
      pool.query<{ genre: string | null }>(
        `select f.genre
         from public.films f
         where f.id in (
           select pi.film_id
           from public.playlist_items pi
           join public.playlists p on p.id = pi.playlist_id
           where p.user_id = $1
           union
           select r.film_id
           from public.ratings r
           where r.user_id = $1
         )
         and f.genre is not null`,
        [user.id]
      )
    ]);

    const genreCounts = new Map<string, number>();
    let totalGenreTags = 0;

    for (const row of genresResult.rows) {
      if (!row.genre) continue;
      for (const raw of row.genre.split(',')) {
        const cleaned = raw.trim();
        if (!cleaned) continue;
        genreCounts.set(cleaned, (genreCounts.get(cleaned) ?? 0) + 1);
        totalGenreTags += 1;
      }
    }

    const top_genres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([name, count]) => ({
        name,
        count,
        percent: totalGenreTags > 0 ? Math.round((count / totalGenreTags) * 100) : 0
      }));

    return res.json({
      recent_reviews: reviewsResult.rows,
      top_genres
    });
  })
);
