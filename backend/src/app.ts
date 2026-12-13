import express, { Request, Response } from 'express';
import cors from 'cors';
import prisma from './config/db';
import authRouter from './modules/auth/auth.routes';
import eventRouter from './modules/events/event.routes';
import bookingRouter from './modules/bookings/booking.routes';
import { errorMiddleware } from './middlewares/error.middleware';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api', bookingRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorMiddleware);

export default app;

