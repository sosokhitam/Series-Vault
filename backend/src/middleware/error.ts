import type { NextFunction, Request, Response } from 'express';

export function notFound(req: Request, res: Response) {
  res.status(404).json({ error: 'Not Found', path: req.originalUrl });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
) {
  if (res.headersSent) {
    return next(error);
  }

  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
      ? (error as { status: number }).status
      : 500;

  if (status >= 500) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[error] ${status}: ${message}`);
  }

  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : 'Permintaan tidak valid'
  });
}
