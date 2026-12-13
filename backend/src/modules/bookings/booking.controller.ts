import { Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors';
import { bookingService } from './booking.service';

export const bookingController = {
  async book(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const booking = await bookingService.book(
      req.user.id,
      String(req.params.id),
      req.body?.tickets
    );
    res.status(201).json(booking);
  },

  async addSeats(req: Request, res: Response): Promise<void> {
    const event = await bookingService.addSeats(
      String(req.params.id),
      req.body?.seats
    );
    res.status(200).json(event);
  },

  async getMyBookings(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const bookings = await bookingService.getUserBookings(req.user.id);
    res.status(200).json(bookings);
  },

  async cancel(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const booking = await bookingService.cancel(
      String(req.params.id),
      req.user.id
    );
    res.status(200).json(booking);
  },
};

