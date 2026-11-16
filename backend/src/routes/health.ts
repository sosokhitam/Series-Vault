import { Router } from 'express';
import { pool } from '../lib/db.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let database: 'ok' | 'unreachable' = 'unreachable';

  try {
    await pool.query('select 1');
    database = 'ok';
  } catch {
    database = 'unreachable';
  }

  res.json({
    status: 'ok',
    service: 'seriesvault-api',
    database,
    timestamp: new Date().toISOString()
  });
});
