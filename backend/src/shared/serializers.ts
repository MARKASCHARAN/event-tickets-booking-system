import { Booking, BookingStatus, Event } from '@prisma/client';

export interface EventDTO {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDTO {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingWithEventDTO extends BookingDTO {
  event: EventDTO;
}

export function serializeEvent(event: Event): EventDTO {
  return {
    ...event,
    ticketPrice: Number(event.ticketPrice),
  };
}

export function serializeBooking(booking: Booking): BookingDTO {
  return {
    ...booking,
    totalPrice: Number(booking.totalPrice),
  };
}

export function serializeBookingWithEvent(
  booking: Booking & { event: Event }
): BookingWithEventDTO {
  return {
    ...serializeBooking(booking),
    event: serializeEvent(booking.event),
  };
}

