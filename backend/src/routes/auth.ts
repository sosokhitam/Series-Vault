import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { env } from '../config/env.js';
import { writeAudit } from '../lib/audit.js';
import { asyncHandler } from '../lib/http.js';
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie
} from '../lib/session.js';
import { supabaseAdmin, supabaseAnon } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { credentialsSchema } from '../schemas/auth.js';

export const authRouter = Router();

function usernameToEmail(username: string) {
  return `${username}@seriesvault.local`;
}

async function revokeSupabaseSession(accessToken: string) {
  try {
    await fetch(`${env.SUPABASE_URL}/auth/v1/logout?scope=local`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`
      }
    });
  } catch {
    return;
  }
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

const loginLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const body = req.body as { username?: unknown } | undefined;
    const username =
      typeof body?.username === 'string' ? body.username.trim().toLowerCase() : 'unknown';
    return `${ipKeyGenerator(req.ip ?? '0.0.0.0')}:${username}`;
  },
  handler: (req, res) => {
    const body = req.body as { username?: unknown } | undefined;
    void writeAudit({
      action: 'auth.login_rate_limited',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { username: typeof body?.username === 'string' ? body.username : null }
    });
    res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam 1 menit.' });
  }
});

authRouter.post(
  '/register',
  registerLimiter,
  asyncHandler(async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const { username, password } = parsed.data;

    const { data: existing } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ error: 'Username sudah dipakai' });
    }

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: usernameToEmail(username),
      password,
      email_confirm: true,
      user_metadata: { username }
    });

    if (createError || !created.user) {
      console.error(`Register failed: ${createError?.message ?? 'unknown error'}`);
      const duplicate = /already|registered|exists/i.test(createError?.message ?? '');
      return res
        .status(duplicate ? 409 : 400)
        .json({ error: duplicate ? 'Username sudah dipakai' : 'Gagal membuat akun' });
    }

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({ id: created.user.id, username }, { onConflict: 'id' });

    if (profileError) {
      console.error(`Profile upsert failed: ${profileError.message}`);
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      return res.status(500).json({ error: 'Gagal menyiapkan profil' });
    }

    await writeAudit({
      actorId: created.user.id,
      action: 'auth.register',
      entity: 'profiles',
      entityId: created.user.id,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { username }
    });

    return res.status(201).json({ user: { id: created.user.id, username, role: 'user' } });
  })
);

authRouter.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
    }

    const { username, password } = parsed.data;

    const { data: authData, error: authError } = await supabaseAnon.auth.signInWithPassword({
      email: usernameToEmail(username),
      password
    });

    if (authError || !authData.session || !authData.user) {
      await writeAudit({
        action: 'auth.login_failed',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { username }
      });
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('username, role, is_active')
      .eq('id', authData.user.id)
      .single<{ username: string; role: 'user' | 'admin'; is_active: boolean }>();

    if (profileError || !profile) {
      await revokeSupabaseSession(authData.session.access_token);
      return res.status(403).json({ error: 'Profil tidak ditemukan' });
    }

    if (!profile.is_active) {
      await revokeSupabaseSession(authData.session.access_token);
      await writeAudit({
        actorId: authData.user.id,
        action: 'auth.login_inactive_account',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { username }
      });
      return res.status(403).json({ error: 'Akun dinonaktifkan oleh admin' });
    }

    setSessionCookie(res, authData.session);

    await writeAudit({
      actorId: authData.user.id,
      action: 'auth.login_success',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { username: profile.username }
    });

    return res.json({
      user: { id: authData.user.id, username: profile.username, role: profile.role }
    });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const session = readSessionCookie(req);
    clearSessionCookie(res);

    if (session) {
      await revokeSupabaseSession(session.access_token);
    }

    return res.status(204).end();
  })
);

authRouter.get('/me', requireAuth, (req, res) => {
  const user = req.user;

  if (!user) {
    return res.status(401).json({ error: 'Belum login' });
  }

  return res.json({
    user: { id: user.id, username: user.username, role: user.role }
  });
});
