import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import type { Request, Response } from 'express';
import { writeAudit } from '../lib/audit.js';
import { pool } from '../lib/db.js';
import { asyncHandler } from '../lib/http.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from '../lib/session.js';
import { requireAuth } from '../middleware/auth.js';
import { rotateCsrf } from '../middleware/csrf.js';
import { loginSchema, registerSchema } from '../schemas/auth.js';

export const authRouter = Router();

// Precomputed valid bcrypt cost-12 hash used when username is not found
// to equalize login response timing and prevent user enumeration.
const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6/8t0nY9e9m8gT7G9mN3p6y4n1s8u2a';

type UserRow = {
  id: string;
  username: string;
  password_hash: string;
  role: 'USER' | 'ADMIN';
  is_active: boolean;
};

function regenerateSession(req: Request) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req: Request) {
  return new Promise<void>((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req: Request) {
  return new Promise<void>((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function rateLimitUsername(req: Request) {
  const body = req.body as { username?: unknown } | undefined;
  return typeof body?.username === 'string' ? body.username.trim().toLowerCase() : 'unknown';
}

const registerLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    void writeAudit({
      action: 'auth.register_rate_limited',
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
    res.status(429).json({ error: 'Terlalu banyak pendaftaran. Coba lagi dalam 1 menit.' });
  }
});

function loginRateLimitHandler(req: Request, res: Response) {
  void writeAudit({
    action: 'auth.login_rate_limited',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    metadata: { username: rateLimitUsername(req) }
  });
  res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam 1 menit.' });
}

const loginLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '0.0.0.0')}:${rateLimitUsername(req)}`,
  handler: loginRateLimitHandler
});

const loginUsernameLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => rateLimitUsername(req),
  handler: loginRateLimitHandler
});

authRouter.get('/csrf', (req, res) => {
  res.json({ csrfToken: req.session.csrfToken });
});

authRouter.post(
  '/register',
  registerLimiter,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const { username, password } = parsed.data;

    const { rows: existing } = await pool.query<{ id: string }>(
      'select id from public.users where username = $1',
      [username]
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Username sudah dipakai' });
    }

    const passwordHash = await hashPassword(password);

    const { rows } = await pool.query<UserRow>(
      `insert into public.users (username, password_hash, role)
       values ($1, $2, 'USER')
       returning id, username, password_hash, role, is_active`,
      [username, passwordHash]
    );

    const user = rows[0];

    if (!user) {
      return res.status(500).json({ error: 'Gagal membuat akun' });
    }

    await writeAudit({
      actorId: user.id,
      action: 'auth.register',
      entity: 'users',
      entityId: user.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { username }
    });

    return res.status(201).json({
      user: { id: user.id, username: user.username, role: user.role },
      csrfToken: req.session.csrfToken
    });
  })
);

authRouter.post(
  '/login',
  loginLimiter,
  loginUsernameLimiter,
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const { username, password } = parsed.data;

    const { rows } = await pool.query<UserRow>(
      `select id, username, password_hash, role, is_active
       from public.users
       where username = $1`,
      [username]
    );

    const user = rows[0];
    const validPassword = await verifyPassword(
      password,
      user ? user.password_hash : DUMMY_PASSWORD_HASH
    );

    if (!user || !validPassword) {
      await writeAudit({
        action: 'auth.login_failed',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { username }
      });
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    if (!user.is_active) {
      await writeAudit({
        actorId: user.id,
        action: 'auth.login_inactive_account',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { username }
      });
      return res.status(403).json({ error: 'Akun dinonaktifkan oleh admin' });
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    const csrfToken = rotateCsrf(req);
    await saveSession(req);

    await writeAudit({
      actorId: user.id,
      action: 'auth.login_success',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { username: user.username }
    });

    return res.json({
      user: { id: user.id, username: user.username, role: user.role },
      csrfToken
    });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const userId = req.session.userId;

    if (userId) {
      await writeAudit({
        actorId: userId,
        action: 'auth.logout',
        ip: req.ip,
        userAgent: req.get('user-agent')
      });
    }

    await destroySession(req);
    res.clearCookie(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
    return res.status(204).end();
  })
);

authRouter.get('/me', requireAuth, (req, res) => {
  const user = req.user;

  if (!user) {
    return res.status(401).json({ error: 'Belum login' });
  }

  return res.json({ user, csrfToken: req.session.csrfToken });
});
