import type { NextFunction, Request, Response } from 'express';
import { supabaseAdmin, supabaseAnon } from '../lib/supabase.js';
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../lib/session.js';

type Profile = {
  username: string;
  role: 'user' | 'admin';
  is_active: boolean;
};

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = readSessionCookie(req);

  if (!session) {
    return res.status(401).json({ error: 'Belum login' });
  }

  try {
    let accessToken = session.access_token;
    let refreshToken = session.refresh_token;

    const { data: userData } = await supabaseAnon.auth.getUser(accessToken);
    let userId = userData.user?.id;

    if (!userId) {
      const { data: refreshed, error: refreshError } = await supabaseAnon.auth.refreshSession({
        refresh_token: refreshToken
      });

      if (refreshError || !refreshed.session || !refreshed.user) {
        clearSessionCookie(res);
        return res.status(401).json({ error: 'Sesi kedaluwarsa, silakan login ulang' });
      }

      userId = refreshed.user.id;
      accessToken = refreshed.session.access_token;
      refreshToken = refreshed.session.refresh_token;
      setSessionCookie(res, refreshed.session);
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('username, role, is_active')
      .eq('id', userId)
      .single<Profile>();

    if (profileError || !profile || !profile.is_active) {
      clearSessionCookie(res);
      return res.status(403).json({ error: 'Akun tidak aktif' });
    }

    req.user = {
      id: userId,
      username: profile.username,
      role: profile.role,
      accessToken,
      refreshToken
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Butuh akses admin' });
  }

  return next();
}
