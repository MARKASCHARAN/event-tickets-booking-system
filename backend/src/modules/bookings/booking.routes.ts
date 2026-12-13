import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth.middleware';
import { validateUuidParam } from '../../middlewares/validate-uuid.middleware';
import { bookingController } from './booking.controller';

const bookingRouter = Router();

bookingRouter.post(
  '/events/:id/book',
  requireAuth,
  validateUuidParam('id'),
  bookingController.book
);
bookingRouter.post(
  '/events/:id/add-seats',
  requireAuth,
  requireAdmin,
  validateUuidParam('id'),
  bookingController.addSeats
);
bookingRouter.get('/bookings/me', requireAuth, bookingController.getMyBookings);
bookingRouter.post(
  '/bookings/:id/cancel',
  requireAuth,
  validateUuidParam('id'),
  bookingController.cancel
);

export default bookingRouter;
