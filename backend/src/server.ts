import app from './app';
import prisma, { ensureDatabaseConstraints } from './config/db';

const PORT = Number(process.env.PORT) || 4000;

async function startServer() {
  await ensureDatabaseConstraints();

  const server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  let isShuttingDown = false;
  const shutdown = (signal: string) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch(async (error) => {
  console.error('Failed to start server:', error);
  await prisma.$disconnect();
  process.exit(1);
});
