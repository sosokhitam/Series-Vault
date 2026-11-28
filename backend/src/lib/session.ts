import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import { env } from '../config/env.js';
import { pool } from './db.js';

const PgStore = connectPgSimple(session);

export const SESSION_COOKIE = 'sv_session';
export const SESSION_MAX_AGE_MS = 30 * 60 * 1000;
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.COOKIE_SECURE,
  path: '/'
};

export const sessionMiddleware = session({
  store: new PgStore({
    pool,
    tableName: 'session',
    createTableIfMissing: false,
    pruneSessionInterval: 15 * 60
  }),
  name: SESSION_COOKIE,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: SESSION_MAX_AGE_MS
  }
});
