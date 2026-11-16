import type { NextFunction, Request, Response } from 'express';
import { pool } from '../lib/db.js';

type UserRow = {
  id: string;
  username: string;
  role: 'USER' | 'ADMIN';
  is_active: boolean;
};

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const userId = req.session.userId;

  if (!userId) {
    return res.status(401).json({ error: 'Belum login' });
  }

  try {
    const { rows } = await pool.query<UserRow>(
      'select id, username, role, is_active from public.users where id = $1',
      [userId]
    );
    const user = rows[0];

    if (!user || !user.is_active) {
      req.session.destroy(() => undefined);
      return res.status(403).json({ error: 'Akun tidak aktif' });
    }

    req.user = { id: user.id, username: user.username, role: user.role };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Butuh akses admin' });
  }

  return next();
}
