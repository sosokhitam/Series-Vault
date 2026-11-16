import { Router } from 'express';
import { authRouter } from './auth.js';
import { healthRouter } from './health.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({ name: 'SeriesVault API', version: '0.2.0' });
});

apiRouter.use('/health', healthRouter);
apiRouter.use(authRouter);
