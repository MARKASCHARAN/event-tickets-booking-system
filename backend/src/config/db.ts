import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function ensureDatabaseConstraints(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_event_seats_non_negative') THEN
        ALTER TABLE "Event" ADD CONSTRAINT chk_event_seats_non_negative CHECK ("seatsAvailable" >= 0);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_event_price_non_negative') THEN
        ALTER TABLE "Event" ADD CONSTRAINT chk_event_price_non_negative CHECK ("ticketPrice" >= 0);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_booking_tickets_positive') THEN
        ALTER TABLE "Booking" ADD CONSTRAINT chk_booking_tickets_positive CHECK ("tickets" >= 1);
      END IF;
    END $$;
  `);
}

export default prisma;
