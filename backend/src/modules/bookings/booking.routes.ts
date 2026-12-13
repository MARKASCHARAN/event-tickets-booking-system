import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth.middleware';
import { bookingController } from './booking.controller';

const bookingRouter = Router();

bookingRouter.post('/events/:id/book', requireAuth, bookingController.book);
bookingRouter.post(
  '/events/:id/add-seats',
  requireAuth,
  requireAdmin,
  bookingController.addSeats
);
bookingRouter.get('/bookings/me', requireAuth, bookingController.getMyBookings);
bookingRouter.post('/bookings/:id/cancel', requireAuth, bookingController.cancel);

export default bookingRouter;

