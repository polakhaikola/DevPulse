import app from './app';
import dotenv from 'dotenv';
import pool, { testConnection } from './config/db';
import { Server } from 'http';

dotenv.config();

let server: Server | undefined;

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  server = app.listen(PORT, () => {
    void testConnection();
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

const gracefulShutdown = (): void => {
  if (!server) {
    return;
  }

  console.log('\n[Server] Graceful shutdown initiated...');

  server.close(() => {
    console.log('[Server] HTTP server closed.');

    pool
      .end()
      .then(() => {
        console.log('[Server] Database connection pool closed.');
        process.exit(0);
      })
      .catch((err: Error) => {
        console.error(
          '[Server] Error closing database connection pool:',
          err.message
        );
        process.exit(1);
      });
  });
};

if (server) {
  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
}

export default app;
