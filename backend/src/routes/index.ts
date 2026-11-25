import { Router } from 'express';
import { adminRouter } from './admin.js';
import { authRouter } from './auth.js';
import { commentsRouter } from './comments.js';
import { filmsRouter } from './films.js';
import { healthRouter } from './health.js';
import { meRouter } from './me.js';
import { playlistsRouter } from './playlists.js';
import { ratingsRouter } from './ratings.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({ name: 'SeriesVault API', version: '0.4.0' });
});

apiRouter.use('/health', healthRouter);
apiRouter.use('/films', filmsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/playlists', playlistsRouter);
apiRouter.use('/ratings', ratingsRouter);
apiRouter.use(commentsRouter);
apiRouter.use('/me', meRouter);
apiRouter.use(authRouter);
