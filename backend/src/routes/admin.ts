import { Router } from 'express';
import { writeAudit } from '../lib/audit.js';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  adminCommentListQuerySchema,
  auditListQuerySchema,
  idParamSchema,
  userStatusSchema
} from '../schemas/admin.js';
import { filmCreateSchema, filmUpdateSchema } from '../schemas/film.js';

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
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type AdminCommentRow = {
  id: string;
  body: string;
  user_id: string;
  username: string;
  film_id: string;
  film_title: string;
  film_kind: 'FILM' | 'SERIES';
  release_year: number | null;
  score: number | null;
  created_at: string;
};

type UserRow = {
  id: string;
  username: string;
  role: 'USER' | 'ADMIN';
  is_active: boolean;
  created_at: string;
};

type AuditRow = {
  id: string;
  action: string;
  entity: string | null;
  entity_id: string | null;
  ip: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor: string | null;
};

const FILM_COLUMNS = `id, kind, title, synopsis, genre, release_year, duration_minutes,
  director, cast_members, poster_url, backdrop_url, created_by, created_at, updated_at`;

const FILM_UPDATE_COLUMNS: Record<string, string> = {
  kind: 'kind',
  title: 'title',
  synopsis: 'synopsis',
  genre: 'genre',
  release_year: 'release_year',
  duration_minutes: 'duration_minutes',
  director: 'director',
  cast: 'cast_members',
  poster_url: 'poster_url',
  backdrop_url: 'backdrop_url'
};

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query<{
      films: number;
      users: number;
      comments: number;
      audit_logs: number;
    }>(
      `select
        (select count(*)::int from public.films) as films,
        (select count(*)::int from public.users where role = 'USER') as users,
        (select count(*)::int from public.comments) as comments,
        (select count(*)::int from public.audit_logs) as audit_logs`
    );

    return res.json(rows[0]);
  })
);

adminRouter.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query<UserRow>(
      `select id, username, role, is_active, created_at
       from public.users
       order by role, username`
    );

    return res.json({ items: rows });
  })
);

adminRouter.patch(
  '/users/:id/status',
  asyncHandler(async (req, res) => {
    const actor = req.user;

    if (!actor) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsedParams = idParamSchema.safeParse(req.params);
    const parsedBody = userStatusSchema.safeParse(req.body);

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: 'Status tidak valid' });
    }

    if (parsedParams.data.id === actor.id) {
      return res.status(403).json({ error: 'Tidak dapat mengubah status akun sendiri' });
    }

    const client = await pool.connect();

    try {
      await client.query('begin');

      const target = await client.query<{ username: string; role: 'USER' | 'ADMIN' }>(
        'select username, role from public.users where id = $1 for update',
        [parsedParams.data.id]
      );

      if (target.rows.length === 0) {
        await client.query('rollback');
        return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
      }

      if (target.rows[0]?.role !== 'USER') {
        await client.query('rollback');
        return res.status(403).json({ error: 'Hanya akun USER yang dapat diubah statusnya' });
      }

      const updated = await client.query<UserRow>(
        `update public.users
         set is_active = $1
         where id = $2
         returning id, username, role, is_active, created_at`,
        [parsedBody.data.is_active, parsedParams.data.id]
      );

      if (!parsedBody.data.is_active) {
        await client.query(
          `delete from public.session where (sess->>'userId') = $1`,
          [parsedParams.data.id]
        );
      }

      await client.query('commit');

      await writeAudit({
        actorId: actor.id,
        action: 'admin.user.status',
        entity: 'users',
        entityId: parsedParams.data.id,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: {
          username: target.rows[0]?.username ?? null,
          is_active: parsedBody.data.is_active
        }
      });

      return res.json({ user: updated.rows[0] });
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  })
);

adminRouter.get(
  '/comments',
  asyncHandler(async (req, res) => {
    const parsed = adminCommentListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Query tidak valid' });
    }

    const { q, limit, offset } = parsed.data;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${q}%`);
      const placeholder = `$${params.length}`;
      conditions.push(
        `(u.username ilike ${placeholder} or f.title ilike ${placeholder} or c.body ilike ${placeholder})`
      );
    }

    const whereClause = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;

    const { rows } = await pool.query<AdminCommentRow>(
      `select c.id, c.body, c.user_id, u.username, c.film_id,
              f.title as film_title, f.kind as film_kind, f.release_year,
              r.score, c.created_at
       from public.comments c
       join public.users u on u.id = c.user_id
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
       join public.users u on u.id = c.user_id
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

adminRouter.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const parsed = auditListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Parameter tidak valid' });
    }

    const { limit, offset, action, actor, from, to } = parsed.data;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (action) {
      params.push(`%${action}%`);
      conditions.push(`a.action ilike $${params.length}`);
    }

    if (actor) {
      params.push(`%${actor}%`);
      conditions.push(`u.username ilike $${params.length}`);
    }

    if (from) {
      params.push(from);
      conditions.push(`a.created_at >= $${params.length}`);
    }

    if (to) {
      params.push(to);
      conditions.push(`a.created_at <= $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
    const queryParams = [...params, limit, offset];

    const { rows } = await pool.query<AuditRow>(
      `select a.id::text, a.action, a.entity, a.entity_id, a.ip, a.metadata,
              a.created_at, u.username as actor
       from public.audit_logs a
       left join public.users u on u.id = a.actor_id
       ${whereClause}
       order by a.created_at desc, a.id desc
       limit $${params.length + 1} offset $${params.length + 2}`,
      queryParams
    );

    const total = await pool.query<{ count: number }>(
      `select count(*)::int as count
       from public.audit_logs a
       left join public.users u on u.id = a.actor_id
       ${whereClause}`,
      params
    );

    const actions = await pool.query<{ action: string }>(
      'select distinct action from public.audit_logs order by action limit 50'
    );

    return res.json({
      items: rows,
      total: total.rows[0]?.count ?? 0,
      limit,
      offset,
      actions: actions.rows.map((row) => row.action)
    });
  })
);

adminRouter.post(
  '/films',
  asyncHandler(async (req, res) => {
    const actor = req.user;

    if (!actor) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsed = filmCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const film = parsed.data;

    const duplicate = await pool.query<{ id: string; title: string; release_year: number | null }>(
      `select id, title, release_year
       from public.films
       where kind = $1
         and lower(trim(title)) = lower(trim($2))
         and release_year is not distinct from $3
       limit 1`,
      [film.kind, film.title, film.release_year ?? null]
    );

    if (duplicate.rows.length > 0) {
      return res.status(409).json({ error: 'Film dengan judul, tahun, dan jenis yang sama sudah ada.' });
    }

    const { rows } = await pool.query<FilmRow>(
      `insert into public.films
        (kind, title, synopsis, genre, release_year, duration_minutes, director, cast_members, poster_url, backdrop_url, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       returning ${FILM_COLUMNS}`,
      [
        film.kind,
        film.title,
        film.synopsis ?? null,
        film.genre ?? null,
        film.release_year ?? null,
        film.duration_minutes ?? null,
        film.director ?? null,
        film.cast ?? null,
        film.poster_url ?? null,
        film.backdrop_url ?? null,
        actor.id
      ]
    );

    await writeAudit({
      actorId: actor.id,
      action: 'admin.film.create',
      entity: 'films',
      entityId: rows[0]?.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { title: film.title, kind: film.kind }
    });

    return res.status(201).json({ film: rows[0] });
  })
);

adminRouter.patch(
  '/films/:id',
  asyncHandler(async (req, res) => {
    const actor = req.user;

    if (!actor) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsedParams = idParamSchema.safeParse(req.params);
    const parsedBody = filmUpdateSchema.safeParse(req.body);

    if (!parsedParams.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const updates = Object.entries(parsedBody.data).filter(
      ([key]) => FILM_UPDATE_COLUMNS[key] !== undefined
    );

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan dikirim' });
    }

    const current = await pool.query<{
      kind: 'FILM' | 'SERIES';
      title: string;
      release_year: number | null;
    }>(
      'select kind, title, release_year from public.films where id = $1',
      [parsedParams.data.id]
    );

    if (current.rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    const currentFilm = current.rows[0];

    if (!currentFilm) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    const nextKind = parsedBody.data.kind ?? currentFilm.kind;
    const nextTitle = parsedBody.data.title ?? currentFilm.title;
    const nextReleaseYear =
      parsedBody.data.release_year !== undefined
        ? parsedBody.data.release_year
        : currentFilm.release_year;

    const duplicate = await pool.query<{ id: string }>(
      `select id
       from public.films
       where kind = $1
         and lower(trim(title)) = lower(trim($2))
         and release_year is not distinct from $3
         and id <> $4
       limit 1`,
      [nextKind, nextTitle, nextReleaseYear, parsedParams.data.id]
    );

    if (duplicate.rows.length > 0) {
      return res.status(409).json({ error: 'Film dengan judul, tahun, dan jenis yang sama sudah ada.' });
    }

    const values: unknown[] = [];
    const assignments = updates.map(([key, value]) => {
      values.push(value);
      return `${FILM_UPDATE_COLUMNS[key]} = $${values.length}`;
    });

    values.push(parsedParams.data.id);

    const { rows } = await pool.query<FilmRow>(
      `update public.films
       set ${assignments.join(', ')}, updated_at = now()
       where id = $${values.length}
       returning ${FILM_COLUMNS}`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    await writeAudit({
      actorId: actor.id,
      action: 'admin.film.update',
      entity: 'films',
      entityId: parsedParams.data.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { fields: updates.map(([key]) => key) }
    });

    return res.json({ film: rows[0] });
  })
);

adminRouter.delete(
  '/films/:id',
  asyncHandler(async (req, res) => {
    const actor = req.user;

    if (!actor) {
      return res.status(401).json({ error: 'Belum login' });
    }

    const parsed = idParamSchema.safeParse(req.params);

    if (!parsed.success) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const { rows } = await pool.query<{ id: string; title: string }>(
      'delete from public.films where id = $1 returning id, title',
      [parsed.data.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Film tidak ditemukan' });
    }

    await writeAudit({
      actorId: actor.id,
      action: 'admin.film.delete',
      entity: 'films',
      entityId: parsed.data.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { title: rows[0]?.title ?? null }
    });

    return res.status(204).end();
  })
);
