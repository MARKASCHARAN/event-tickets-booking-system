import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as SyntaxError & { status?: number }).status === 400
  ) {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

