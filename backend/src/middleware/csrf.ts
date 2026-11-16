import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function createToken() {
  return randomBytes(32).toString('hex');
}

export function ensureCsrf(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = createToken();
  }

  next();
}

export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const provided = req.get('x-csrf-token') ?? '';
  const expected = req.session.csrfToken ?? '';

  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  const valid =
    providedBuffer.length === expectedBuffer.length &&
    expectedBuffer.length > 0 &&
    timingSafeEqual(providedBuffer, expectedBuffer);

  if (!valid) {
    return res.status(403).json({ error: 'CSRF token tidak valid' });
  }

  return next();
}

export function rotateCsrf(req: Request) {
  req.session.csrfToken = createToken();
  return req.session.csrfToken;
}
