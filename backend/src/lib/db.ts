import { Pool } from 'pg';
import { env } from '../config/env.js';
import { databaseSsl } from './databaseSsl.js';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: databaseSsl,
  max: 10
});

pool.on('error', (error) => {
  console.error(`[db] idle client error: ${error.message}`);
});
