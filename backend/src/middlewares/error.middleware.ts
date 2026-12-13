import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../shared/errors';

const PRISMA_ERROR_MAP: Record<string, { status: number; message: string }> = {
  P2002: { status: 409, message: 'Resource already exists' },
  P2003: { status: 409, message: 'Cannot delete event with existing bookings' },
  P2023: { status: 400, message: 'Invalid resource ID format' },
  P2025: { status: 404, message: 'Resource not found' },
};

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

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = PRISMA_ERROR_MAP[err.code];
    if (mapped) {
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }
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
