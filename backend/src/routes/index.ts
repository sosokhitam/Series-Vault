import { Router } from 'express';
import { adminRouter } from './admin.js';
import { authRouter } from './auth.js';
import { filmsRouter } from './films.js';
import { healthRouter } from './health.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({ name: 'SeriesVault API', version: '0.3.0' });
});

apiRouter.use('/health', healthRouter);
apiRouter.use('/films', filmsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use(authRouter);
