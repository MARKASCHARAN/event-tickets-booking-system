import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/db';
import { resetDatabase } from '../helpers/db';

const DAY_MS = 24 * 60 * 60 * 1000;

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * DAY_MS).toISOString();
}

async function registerAndGetToken(role: 'USER' | 'ADMIN', email: string): Promise<string> {
  const res = await request(app).post('/api/auth/register').send({
    name: `${role} Tester`,
    email,
    password: 'password123',
    role,
  });
  return res.body.token;
}

describe('Events API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await registerAndGetToken('ADMIN', 'admin@example.com');
    userToken = await registerAndGetToken('USER', 'user@example.com');
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows an ADMIN to create an event and returns 201', async () => {
      const dateTime = futureIso(5);
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          category: 'Music',
          dateTime,
          ticketPrice: 75.5,
          seatsAvailable: 200,
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeTruthy();
      expect(response.body).toMatchObject({
        eventCode: 'EVT-101',
        name: 'Symphony Night',
        venue: 'Grand Hall',
        category: 'Music',
        seatsAvailable: 200,
      });
      expect(Number(response.body.ticketPrice)).toBe(75.5);
      expect(new Date(response.body.dateTime).toISOString()).toBe(dateTime);
    });

    it('rejects a non-admin USER with 403', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-102',
          name: 'Indie Show',
          venue: 'Club Metro',
          category: 'Music',
          dateTime: futureIso(5),
          ticketPrice: 30,
          seatsAvailable: 50,
        });

      expect(response.status).toBe(403);
      expect(response.body.error).toBeTruthy();
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'EVT-DUP',
        name: 'First Event',
        venue: 'Main Arena',
        category: 'Sports',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      };

      const firstRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(firstRes.status).toBe(201);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toBeTruthy();
    });

    it('rejects missing fields, invalid values, or negative price/seats with 400', async () => {
      const missingRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete Event' });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error).toBeTruthy();

      const negPriceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-NEG-PRICE',
          name: 'Bad Price Event',
          venue: 'Hall A',
          category: 'Theater',
          dateTime: futureIso(4),
          ticketPrice: -10,
          seatsAvailable: 20,
        });
      expect(negPriceRes.status).toBe(400);
      expect(negPriceRes.body.error).toBeTruthy();

      const negSeatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-NEG-SEATS',
          name: 'Bad Seats Event',
          venue: 'Hall A',
          category: 'Theater',
          dateTime: futureIso(4),
          ticketPrice: 25,
          seatsAvailable: -5,
        });
      expect(negSeatsRes.status).toBe(400);
      expect(negSeatsRes.body.error).toBeTruthy();
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted chronologically, excluding past events', async () => {
      await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST',
          name: 'Past Concert',
          venue: 'Old Theater',
          category: 'Music',
          dateTime: new Date(Date.now() - 2 * DAY_MS),
          ticketPrice: 40,
          seatsAvailable: 100,
        },
      });

      const laterDate = futureIso(10);
      const soonerDate = futureIso(2);

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-LATER',
          name: 'Later Event',
          venue: 'Stadium',
          category: 'Sports',
          dateTime: laterDate,
          ticketPrice: 80,
          seatsAvailable: 300,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-SOONER',
          name: 'Sooner Event',
          venue: 'Jazz Club',
          category: 'Music',
          dateTime: soonerDate,
          ticketPrice: 45,
          seatsAvailable: 80,
        });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
      expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-SOONER',
        'EVT-LATER',
      ]);
    });

    it('rejects unauthenticated access to /api/events and /api/events/search with 401', async () => {
      const listRes = await request(app).get('/api/events');
      expect(listRes.status).toBe(401);
      expect(listRes.body.error).toBeTruthy();

      const searchRes = await request(app).get('/api/events/search?name=rock');
      expect(searchRes.status).toBe(401);
      expect(searchRes.body.error).toBeTruthy();
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'SRCH-1',
          name: 'Rock Festival',
          venue: 'Madison Square Garden',
          category: 'Music',
          dateTime: futureIso(3),
          ticketPrice: 120,
          seatsAvailable: 500,
        },
        {
          eventCode: 'SRCH-2',
          name: 'Jazz Evening',
          venue: 'Blue Note Club',
          category: 'Music',
          dateTime: futureIso(6),
          ticketPrice: 55,
          seatsAvailable: 120,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Tech Summit',
          venue: 'Convention Center',
          category: 'Conference',
          dateTime: futureIso(12),
          ticketPrice: 250,
          seatsAvailable: 1000,
        },
      ];

      for (const event of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(event);
      }
    });

    it('filters by name, venue, and category individually', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-1']);

      const byVenue = await request(app)
        .get('/api/events/search?venue=blue%20note')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-2']);

      const byCategory = await request(app)
        .get('/api/events/search?category=Music')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-1',
        'SRCH-2',
      ]);
    });

    it('filters by date range (startDate/endDate) and price range (minPrice/maxPrice)', async () => {
      const startDate = futureIso(4);
      const endDate = futureIso(8);
      const byDate = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-2']);

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=150')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-1',
        'SRCH-2',
      ]);
    });

    it('combines multiple search filters accurately', async () => {
      const startDate = futureIso(1);
      const endDate = futureIso(10);
      const combined = await request(app)
        .get(
          `/api/events/search?category=Music&venue=Madison&minPrice=100&maxPrice=200&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
        )
        .set('Authorization', `Bearer ${userToken}`);

      expect(combined.status).toBe(200);
      expect(combined.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-1']);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update event fields and keep its own existing eventCode', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-UPD',
          name: 'Original Title',
          venue: 'Old Venue',
          category: 'Theater',
          dateTime: futureIso(7),
          ticketPrice: 60,
          seatsAvailable: 150,
        });
      const eventId = createRes.body.id;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-UPD',
          name: 'Updated Title',
          venue: 'New Venue',
          ticketPrice: 70,
          seatsAvailable: 180,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body).toMatchObject({
        id: eventId,
        eventCode: 'EVT-UPD',
        name: 'Updated Title',
        venue: 'New Venue',
        seatsAvailable: 180,
      });
      expect(Number(updateRes.body.ticketPrice)).toBe(70);
    });

    it('rejects changing eventCode to another existing event code with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-ONE',
          name: 'Event One',
          venue: 'Venue One',
          category: 'Music',
          dateTime: futureIso(5),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      const secondRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-TWO',
          name: 'Event Two',
          venue: 'Venue Two',
          category: 'Music',
          dateTime: futureIso(6),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      const conflictRes = await request(app)
        .put(`/api/events/${secondRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-ONE' });

      expect(conflictRes.status).toBe(409);
      expect(conflictRes.body.error).toBeTruthy();
    });

    it('rejects non-admin USER update with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-AUTH',
          name: 'Protected Event',
          venue: 'Venue',
          category: 'Music',
          dateTime: futureIso(5),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      const forbiddenRes = await request(app)
        .put(`/api/events/${createRes.body.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Title' });

      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error).toBeTruthy();
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows ADMIN to delete an existing event', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DEL',
          name: 'To Be Deleted',
          venue: 'Arena',
          category: 'Comedy',
          dateTime: futureIso(5),
          ticketPrice: 35,
          seatsAvailable: 90,
        });

      const deleteRes = await request(app)
        .delete(`/api/events/${createRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(deleteRes.status);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body).toEqual([]);
    });

    it('rejects non-admin USER deletion with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-NODEL',
          name: 'Admin Only Delete',
          venue: 'Arena',
          category: 'Comedy',
          dateTime: futureIso(5),
          ticketPrice: 35,
          seatsAvailable: 90,
        });

      const forbiddenRes = await request(app)
        .delete(`/api/events/${createRes.body.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error).toBeTruthy();
    });

    it('returns 404 when deleting a non-existent event ID', async () => {
      const notFoundRes = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.error).toBeTruthy();
    });

    it('returns 400 for malformed UUID parameters on update and delete', async () => {
      const putRes = await request(app)
        .put('/api/events/not-a-valid-uuid')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Should Fail' });

      expect(putRes.status).toBe(400);
      expect(putRes.body.error).toBe('Invalid resource ID format');

      const deleteRes = await request(app)
        .delete('/api/events/not-a-valid-uuid')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteRes.status).toBe(400);
      expect(deleteRes.body.error).toBe('Invalid resource ID format');
    });

    it('returns 409 when deleting an event that has active bookings', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-ACTIVE-BOOKINGS',
          name: 'Booked Event',
          venue: 'Main Arena',
          category: 'Music',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 20,
        });

      const bookRes = await request(app)
        .post(`/api/events/${createRes.body.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const deleteRes = await request(app)
        .delete(`/api/events/${createRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteRes.status).toBe(409);
      expect(deleteRes.body.error).toBe('Cannot delete event with existing bookings');
    });
  });
});

