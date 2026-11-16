import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import { env } from '../config/env.js';
import { pool } from './db.js';

const PgStore = connectPgSimple(session);

export const SESSION_COOKIE = 'sv_session';
export const SESSION_MAX_AGE_MS = 30 * 60 * 1000;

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
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/'
  }
});
