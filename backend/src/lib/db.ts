import { Pool } from 'pg';
import { env } from '../config/env.js';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10
});

pool.on('error', (error) => {
  console.error(`[db] idle client error: ${error.message}`);
});
