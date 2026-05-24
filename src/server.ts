import app from './app';
import pool from './config/db';

const PORT = process.env.PORT || 5000;

// Start the Express HTTP Server
const server = app.listen(PORT, () => {
  console.log(`[Server] Running on port ${PORT}`);
});

/**
 * Handle graceful shutdown of HTTP server and database connection pool.
 */
const gracefulShutdown = (): void => {
  console.log('\n[Server] Graceful shutdown initiated...');
  
  server.close(() => {
    console.log('[Server] HTTP server closed.');
    
    pool.end()
      .then(() => {
        console.log('[Server] Database connection pool closed.');
        process.exit(0);
      })
      .catch((err: Error) => {
        console.error('[Server] Error closing database connection pool:', err.message);
        process.exit(1);
      });
  });
};

// Listen for termination signals to perform graceful shutdown
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
