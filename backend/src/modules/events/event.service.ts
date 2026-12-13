import { Event, Prisma } from '@prisma/client';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors';
import {
  eventRepository,
  EventSearchFilters,
  UpdateEventData,
} from './event.repository';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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

export interface EventPayloadInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export interface EventSearchQueryInput {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
}

function serializeEvent(event: Event): EventDTO {
  return {
    ...event,
    ticketPrice: Number(event.ticketPrice),
  };
}

function parseRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} is required`);
  }
  return value.trim();
}

function parseOptionalFilterString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseValidDate(value: unknown, fieldName: string, isEndDateOnly = false): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new ValidationError(`${fieldName} must be a valid date`);
  }

  if (isEndDateOnly && typeof value === 'string' && DATE_ONLY_REGEX.test(value.trim())) {
    const endOfDay = new Date(`${value.trim()}T23:59:59.999Z`);
    if (!Number.isNaN(endOfDay.getTime())) {
      return endOfDay;
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid date`);
  }
  return parsed;
}

function parseNonNegativeNumber(value: unknown, fieldName: string): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative number`);
  }
  return num;
}

function parseNonNegativeInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative integer`);
  }
  return value;
}

function handlePrismaEventError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictError('Event code already exists');
    }
    if (error.code === 'P2025') {
      throw new NotFoundError('Event not found');
    }
  }
  throw error;
}

export const eventService = {
  async create(input: EventPayloadInput): Promise<EventDTO> {
    const eventCode = parseRequiredString(input.eventCode, 'eventCode');
    const name = parseRequiredString(input.name, 'name');
    const venue = parseRequiredString(input.venue, 'venue');
    const category = parseRequiredString(input.category, 'category');
    const dateTime = parseValidDate(input.dateTime, 'dateTime');
    const ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    const seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');

    const existing = await eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError('Event code already exists');
    }

    try {
      const event = await eventRepository.create({
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      });
      return serializeEvent(event);
    } catch (error) {
      handlePrismaEventError(error);
    }
  },

  async listUpcoming(): Promise<EventDTO[]> {
    const events = await eventRepository.findUpcoming(new Date());
    return events.map(serializeEvent);
  },

  async search(query: EventSearchQueryInput): Promise<EventDTO[]> {
    const filters: EventSearchFilters = {
      name: parseOptionalFilterString(query.name),
      venue: parseOptionalFilterString(query.venue),
      category: parseOptionalFilterString(query.category),
    };

    const startDateRaw = parseOptionalFilterString(query.startDate);
    if (startDateRaw !== undefined) {
      filters.startDate = parseValidDate(startDateRaw, 'startDate');
    }

    const endDateRaw = parseOptionalFilterString(query.endDate);
    if (endDateRaw !== undefined) {
      filters.endDate = parseValidDate(endDateRaw, 'endDate', true);
    }

    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new ValidationError('startDate must be before or equal to endDate');
    }

    const minPriceRaw = parseOptionalFilterString(query.minPrice);
    if (minPriceRaw !== undefined) {
      filters.minPrice = parseNonNegativeNumber(minPriceRaw, 'minPrice');
    }

    const maxPriceRaw = parseOptionalFilterString(query.maxPrice);
    if (maxPriceRaw !== undefined) {
      filters.maxPrice = parseNonNegativeNumber(maxPriceRaw, 'maxPrice');
    }

    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice must be less than or equal to maxPrice');
    }

    const events = await eventRepository.search(filters, new Date());
    return events.map(serializeEvent);
  },

  async update(id: string, input: EventPayloadInput): Promise<EventDTO> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updateData: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      const nextCode = parseRequiredString(input.eventCode, 'eventCode');
      if (nextCode !== existing.eventCode) {
        const collision = await eventRepository.findByEventCode(nextCode);
        if (collision) {
          throw new ConflictError('Event code already exists');
        }
      }
      updateData.eventCode = nextCode;
    }

    if (input.name !== undefined) {
      updateData.name = parseRequiredString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      updateData.venue = parseRequiredString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      updateData.category = parseRequiredString(input.category, 'category');
    }
    if (input.dateTime !== undefined) {
      updateData.dateTime = parseValidDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    }
    if (input.seatsAvailable !== undefined) {
      updateData.seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
    }

    if (Object.keys(updateData).length === 0) {
      throw new ValidationError('At least one field must be provided for update');
    }

    try {
      const updated = await eventRepository.update(id, updateData);
      return serializeEvent(updated);
    } catch (error) {
      handlePrismaEventError(error);
    }
  },

  async delete(id: string): Promise<void> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    try {
      await eventRepository.delete(id);
    } catch (error) {
      handlePrismaEventError(error);
    }
  },
};

