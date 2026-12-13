import { ValidationError } from '../../shared/errors';
import { BookingDTO, BookingWithEventDTO, EventDTO } from '../../shared/serializers';
import { bookingRepository } from './booking.repository';

function parsePositiveInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldName} must be a positive integer`);
  }
  return value;
}

export const bookingService = {
  book(userId: string, eventId: string, ticketsInput: unknown): Promise<BookingDTO> {
    const tickets = parsePositiveInteger(ticketsInput, 'tickets');
    return bookingRepository.createBookingWithLock(userId, eventId, tickets);
  },

  addSeats(eventId: string, seatsInput: unknown): Promise<EventDTO> {
    const seats = parsePositiveInteger(seatsInput, 'seats');
    return bookingRepository.addSeats(eventId, seats);
  },

  getUserBookings(userId: string): Promise<BookingWithEventDTO[]> {
    return bookingRepository.findByUserId(userId);
  },

  cancel(bookingId: string, userId: string): Promise<BookingDTO> {
    return bookingRepository.cancelBookingWithLock(bookingId, userId);
  },
};

