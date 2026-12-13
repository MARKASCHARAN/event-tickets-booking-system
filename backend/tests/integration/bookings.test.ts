import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/db';
import { resetDatabase } from '../helpers/db';

const DAY_MS = 24 * 60 * 60 * 1000;

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * DAY_MS).toISOString();
}

async function registerUser(
  role: 'USER' | 'ADMIN',
  email: string
): Promise<{ token: string; userId: string }> {
  const res = await request(app).post('/api/auth/register').send({
    name: `${role} Tester`,
    email,
    password: 'password123',
    role,
  });
  return { token: res.body.token, userId: res.body.user.id };
}

async function createEvent(
  adminToken: string,
  overrides: Partial<{
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }> = {}
) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      eventCode: overrides.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      name: overrides.name ?? 'Sample Concert',
      venue: overrides.venue ?? 'Main Arena',
      category: overrides.category ?? 'Music',
      dateTime: overrides.dateTime ?? futureIso(7),
      ticketPrice: overrides.ticketPrice ?? 50,
      seatsAvailable: overrides.seatsAvailable ?? 10,
    });
  return res.body;
}

describe('Bookings & Seat Management API', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;
  let otherUserToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await registerUser('ADMIN', 'admin@example.com');
    const user = await registerUser('USER', 'user@example.com');
    const otherUser = await registerUser('USER', 'other@example.com');
    adminToken = admin.token;
    userToken = user.token;
    userId = user.userId;
    otherUserToken = otherUser.token;
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books whole-number tickets, decrements seatsAvailable, and calculates totalPrice', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'BOOK-101',
        ticketPrice: 45.5,
        seatsAvailable: 10,
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeTruthy();
      expect(response.body).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 3,
        status: 'confirmed',
      });
      expect(Number(response.body.totalPrice)).toBe(136.5);
      expect(response.body.bookedAt).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('keeps existing booking totalPrice immutable if event ticketPrice changes later', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'BOOK-PRICE',
        ticketPrice: 50,
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      expect(Number(bookRes.body.totalPrice)).toBe(100);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 125 });
      expect(updateRes.status).toBe(200);

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body).toHaveLength(1);
      expect(Number(myBookingsRes.body[0].totalPrice)).toBe(100);
    });

    it('rejects 0, negative, decimal, non-numeric, and excessive ticket counts with 400 without altering seats', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'BOOK-INVALID',
        seatsAvailable: 5,
      });

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: 'two' },
        { tickets: 6 },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);

        expect(res.status).toBe(400);
        expect(res.body.error).toBeTruthy();
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(5);
    });

    it('rejects booking an event whose dateTime has already passed with 400', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BOOK-PAST',
          name: 'Past Show',
          venue: 'Old Hall',
          category: 'Music',
          dateTime: new Date(Date.now() - DAY_MS),
          ticketPrice: 40,
          seatsAvailable: 10,
        },
      });

      const response = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeTruthy();

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(10);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'BOOK-CONCURRENT',
        ticketPrice: 60,
        seatsAvailable: 2,
      });

      const tokens = [userToken, otherUserToken, userToken, otherUserToken, userToken, otherUserToken];

      const responses = await Promise.all(
        tokens.map((token) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${token}`)
            .send({ tickets: 1 })
        )
      );

      const succeeded = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 400);

      expect(succeeded).toHaveLength(2);
      expect(rejected).toHaveLength(4);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(0);

      const bookingCount = await prisma.booking.count({
        where: { eventId: event.id, status: 'confirmed' },
      });
      expect(bookingCount).toBe(2);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and rejects non-admin and invalid seat counts', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'SEATS-101',
        seatsAvailable: 10,
      });

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error).toBeTruthy();

      for (const invalidSeats of [0, -5, 2.5, 'ten']) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: invalidSeats });
        expect(badRes.status).toBe(400);
        expect(badRes.body.error).toBeTruthy();
      }

      const addRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(addRes.status).toBe(200);
      expect(addRes.body.seatsAvailable).toBe(60);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const eventOne = await createEvent(adminToken, {
        eventCode: 'ME-1',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'Music',
        ticketPrice: 40,
        seatsAvailable: 20,
      });
      const eventTwo = await createEvent(adminToken, {
        eventCode: 'ME-2',
        name: 'Comedy Show',
        venue: 'Laugh Club',
        category: 'Comedy',
        ticketPrice: 30,
        seatsAvailable: 20,
      });

      await request(app)
        .post(`/api/events/${eventOne.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${eventTwo.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const meRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(meRes.status).toBe(200);
      expect(Array.isArray(meRes.body)).toBe(true);
      expect(meRes.body).toHaveLength(1);
      expect(meRes.body[0]).toMatchObject({
        userId,
        eventId: eventOne.id,
        tickets: 2,
        status: 'confirmed',
        event: {
          id: eventOne.id,
          eventCode: 'ME-1',
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'Music',
        },
      });
      expect(Number(meRes.body[0].totalPrice)).toBe(80);
      expect(meRes.body[0].bookedAt).toBeTruthy();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event dateTime and restores seats', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'CANCEL-1',
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      expect(bookRes.status).toBe(201);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by a different user with 403', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'CANCEL-403',
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      const forbiddenRes = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('rejects cancellation once event dateTime has passed with 400', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'CANCEL-PAST',
        dateTime: futureIso(3),
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(Date.now() - DAY_MS) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling an already-cancelled booking without restoring seats twice', async () => {
      const event = await createEvent(adminToken, {
        eventCode: 'CANCEL-TWICE',
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect([400, 409]).toContain(secondCancel.status);
      expect(secondCancel.body.error).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(10);
    });
  });

  describe('Malformed UUID regression checks', () => {
    it('returns 400 for malformed UUID parameters on book, add-seats, and cancel routes', async () => {
      const bookRes = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(bookRes.status).toBe(400);
      expect(bookRes.body.error).toBe('Invalid resource ID format');

      const addSeatsRes = await request(app)
        .post('/api/events/not-a-uuid/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 5 });
      expect(addSeatsRes.status).toBe(400);
      expect(addSeatsRes.body.error).toBe('Invalid resource ID format');

      const cancelRes = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toBe('Invalid resource ID format');
    });
  });
});

