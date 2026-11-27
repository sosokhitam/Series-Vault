import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { ensureCsrf, requireCsrf } from './middleware/csrf.js';
import { errorHandler, notFound } from './middleware/error.js';
import { requireSameOrigin } from './middleware/origin.js';
import { apiRouter } from './routes/index.js';
import { healthRouter } from './routes/health.js';
import { sessionMiddleware } from './lib/session.js';

export const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet());

// Healthcheck sengaja dipasang sebelum session/DB agar status container
// mencerminkan liveness API, bukan ketersediaan Postgres.
app.use('/api/health', healthRouter);

app.use(express.json({ limit: '100kb' }));
app.use(sessionMiddleware);
app.use(requireSameOrigin);
app.use(ensureCsrf);
app.use(requireCsrf);
app.use(
  '/api',
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false
  }),
  apiRouter
);
app.use(notFound);
app.use(errorHandler);
