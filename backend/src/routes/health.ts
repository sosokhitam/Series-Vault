import { Router } from 'express';
import { env } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let supabase: 'ok' | 'unreachable' = 'unreachable';

  try {
    const response = await fetch(`${env.SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: env.SUPABASE_ANON_KEY },
      signal: AbortSignal.timeout(3000)
    });
    if (response.ok) {
      supabase = 'ok';
    }
  } catch {
    supabase = 'unreachable';
  }

  res.json({
    status: 'ok',
    service: 'seriesvault-api',
    supabase,
    timestamp: new Date().toISOString()
  });
});
