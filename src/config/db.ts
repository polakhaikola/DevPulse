import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not set in the environment variables.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
});

// Test connection on startup
pool.connect()
  .then((client) => {
    console.log('Database connected successfully');
    client.release();
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
  });

export default pool;
