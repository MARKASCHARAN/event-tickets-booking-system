import { Event, Prisma } from '@prisma/client';
import prisma from '../../config/db';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export const eventRepository = {
  create(data: CreateEventData): Promise<Event> {
    return prisma.event.create({ data });
  },

  findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  },

  findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: {
        dateTime: { gt: now },
      },
      orderBy: { dateTime: 'asc' },
    });
  },

  search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    const andConditions: Prisma.EventWhereInput[] = [
      { dateTime: { gt: now } },
    ];

    if (filters.name) {
      andConditions.push({ name: { contains: filters.name, mode: 'insensitive' } });
    }
    if (filters.venue) {
      andConditions.push({ venue: { contains: filters.venue, mode: 'insensitive' } });
    }
    if (filters.category) {
      andConditions.push({ category: { contains: filters.category, mode: 'insensitive' } });
    }
    if (filters.startDate) {
      andConditions.push({ dateTime: { gte: filters.startDate } });
    }
    if (filters.endDate) {
      andConditions.push({ dateTime: { lte: filters.endDate } });
    }
    if (filters.minPrice !== undefined) {
      andConditions.push({ ticketPrice: { gte: filters.minPrice } });
    }
    if (filters.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: { lte: filters.maxPrice } });
    }

    return prisma.event.findMany({
      where: { AND: andConditions },
      orderBy: { dateTime: 'asc' },
    });
  },

  update(id: string, data: UpdateEventData): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  },

  delete(id: string): Promise<Event> {
    return prisma.event.delete({
      where: { id },
    });
  },
};

