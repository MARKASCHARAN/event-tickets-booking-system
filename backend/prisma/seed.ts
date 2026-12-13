import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

function futureDate(daysFromNow: number, hourUtc = 19): Date {
  const date = new Date(Date.now() + daysFromNow * DAY_MS);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

async function seed() {
  const [adminPasswordHash, userPasswordHash] = await Promise.all([
    bcrypt.hash('Admin@1234', 10),
    bcrypt.hash('User@1234', 10),
  ]);

  await prisma.user.upsert({
    where: { email: 'organizer@eventix.dev' },
    update: {
      name: 'Alex Rivera',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      name: 'Alex Rivera',
      email: 'organizer@eventix.dev',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'attendee@eventix.dev' },
    update: {
      name: 'Jordan Lee',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
    create: {
      name: 'Jordan Lee',
      email: 'attendee@eventix.dev',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const events = [
    {
      eventCode: 'EVT-101',
      name: 'Midnight Synthwave Live',
      venue: 'Brooklyn Steel, NY',
      category: 'Concert',
      dateTime: futureDate(10, 20),
      ticketPrice: 65.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-102',
      name: 'Cloud & AI Builders Summit',
      venue: 'Moscone West, San Francisco',
      category: 'Conference',
      dateTime: futureDate(16, 17),
      ticketPrice: 149.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'EVT-103',
      name: 'Metro City Derby Finals',
      venue: 'National Arena, Chicago',
      category: 'Sports',
      dateTime: futureDate(23, 18),
      ticketPrice: 95.0,
      seatsAvailable: 40,
    },
    {
      eventCode: 'EVT-104',
      name: 'The Glass Orchestra',
      venue: 'Lyric Theatre, London',
      category: 'Theatre',
      dateTime: futureDate(30, 19),
      ticketPrice: 80.0,
      seatsAvailable: 30,
    },
    {
      eventCode: 'EVT-105',
      name: 'Indie Acoustic Rooftop Sessions',
      venue: 'Skyline Terrace, Austin',
      category: 'Concert',
      dateTime: futureDate(37, 21),
      ticketPrice: 35.0,
      seatsAvailable: 12,
    },
    {
      eventCode: 'EVT-106',
      name: 'Symphony Under the Stars',
      venue: 'Royal Albert Hall, London',
      category: 'Concert',
      dateTime: futureDate(45, 20),
      ticketPrice: 110.0,
      seatsAvailable: 0,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
      },
      create: event,
    });
  }

  console.log('Seeded 2 demo accounts and 6 upcoming events.');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

