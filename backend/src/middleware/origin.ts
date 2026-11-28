import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractRefererOrigin(referer: string | undefined): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

export function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get('origin');
  const refererOrigin = extractRefererOrigin(req.get('referer'));
  const effectiveOrigin = origin ?? refererOrigin;

  if (effectiveOrigin && effectiveOrigin !== env.APP_ORIGIN) {
    return res.status(403).json({ error: 'Origin tidak diizinkan' });
  }

  if (!effectiveOrigin && env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Header Origin atau Referer wajib disertakan' });
  }

  return next();
}
