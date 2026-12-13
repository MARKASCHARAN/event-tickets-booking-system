import { BookingStatus, Prisma } from '@prisma/client';
import prisma from '../../config/db';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors';
import {
  BookingDTO,
  BookingWithEventDTO,
  EventDTO,
  serializeBooking,
  serializeBookingWithEvent,
  serializeEvent,
} from '../../shared/serializers';

interface LockedEventRow {
  id: string;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  seatsAvailable: number;
}

interface LockedBookingRow {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  status: BookingStatus;
}

export const bookingRepository = {
  async createBookingWithLock(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingDTO> {
    const booking = await prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT "id", "dateTime", "ticketPrice", "seatsAvailable"
        FROM "Event"
        WHERE "id" = ${eventId}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        throw new NotFoundError('Event not found');
      }

      const event = lockedEvents[0];

      if (new Date(event.dateTime) <= new Date()) {
        throw new ValidationError('Cannot book tickets for a past event');
      }

      if (tickets > event.seatsAvailable) {
        throw new ValidationError('Not enough seats available');
      }

      const totalPrice = new Prisma.Decimal(event.ticketPrice).mul(tickets);

      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
        },
      });
    });

    return serializeBooking(booking);
  },

  async addSeats(eventId: string, seats: number): Promise<EventDTO> {
    const updatedEvent = await prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "Event"
        WHERE "id" = ${eventId}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        throw new NotFoundError('Event not found');
      }

      return tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: seats },
        },
      });
    });

    return serializeEvent(updatedEvent);
  },

  async findByUserId(userId: string): Promise<BookingWithEventDTO[]> {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });

    return bookings.map(serializeBookingWithEvent);
  },

  async cancelBookingWithLock(
    bookingId: string,
    userId: string
  ): Promise<BookingDTO> {
    const cancelledBooking = await prisma.$transaction(async (tx) => {
      const lockedBookings = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT "id", "userId", "eventId", "tickets", "status"
        FROM "Booking"
        WHERE "id" = ${bookingId}
        FOR UPDATE
      `;

      if (lockedBookings.length === 0) {
        throw new NotFoundError('Booking not found');
      }

      const booking = lockedBookings[0];

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status !== BookingStatus.confirmed) {
        throw new ConflictError('Booking is already cancelled');
      }

      const lockedEvents = await tx.$queryRaw<Array<{ id: string; dateTime: Date }>>`
        SELECT "id", "dateTime"
        FROM "Event"
        WHERE "id" = ${booking.eventId}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(lockedEvents[0].dateTime) <= new Date()) {
        throw new ValidationError('Cannot cancel booking after the event has started');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.cancelled,
        },
      });
    });

    return serializeBooking(cancelledBooking);
  },
};

