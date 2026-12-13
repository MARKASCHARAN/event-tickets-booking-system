import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import prisma from './config/db';
import authRouter from './modules/auth/auth.routes';
import eventRouter from './modules/events/event.routes';
import bookingRouter from './modules/bookings/booking.routes';
import { errorMiddleware } from './middlewares/error.middleware';

export const app = express();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later' },
  skip: () => process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST),
});

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) {
    return true;
  }

  const normalizedOrigin = origin.replace(/\/+$/, '');
  const envOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...envOrigins,
  ]);

  if (allowedOrigins.has(normalizedOrigin)) {
    return true;
  }

  return /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalizedOrigin);
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, isAllowedOrigin(origin));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/auth', authRateLimiter, authRouter);
app.use('/api/events', eventRouter);
app.use('/api', bookingRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorMiddleware);

export default app;
