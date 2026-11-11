import type { Session } from '@supabase/supabase-js';
import type { Request, Response } from 'express';
import { env } from '../config/env.js';

export const SESSION_COOKIE = 'sv_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionTokens = {
  access_token: string;
  refresh_token: string;
};

export function setSessionCookie(res: Response, session: Session) {
  const payload = JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token
  });

  res.cookie(SESSION_COOKIE, payload, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    signed: true,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function readSessionCookie(req: Request): SessionTokens | null {
  const raw = req.signedCookies?.[SESSION_COOKIE];

  if (typeof raw !== 'string' || raw.length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SessionTokens>;

    if (typeof parsed.access_token === 'string' && typeof parsed.refresh_token === 'string') {
      return {
        access_token: parsed.access_token,
        refresh_token: parsed.refresh_token
      };
    }
  } catch {
    return null;
  }

  return null;
}
