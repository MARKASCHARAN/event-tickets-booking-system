import prisma from '../../src/config/db';

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRaw`TRUNCATE TABLE "User" RESTART IDENTITY CASCADE`;
}

