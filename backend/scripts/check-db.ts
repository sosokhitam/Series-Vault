import { config } from 'dotenv';
import { Client } from 'pg';
import { databaseSsl } from '../src/lib/databaseSsl.js';

config({ quiet: true });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL belum diisi.');
  process.exit(1);
}

const url = new URL(connectionString);
console.log(
  `host=${url.hostname} port=${url.port || '5432'} db=${url.pathname.replace('/', '')} sslmode=${
    url.searchParams.get('sslmode') ?? 'none'
  }`
);

const client = new Client({ connectionString, ssl: databaseSsl });

try {
  await client.connect();
  const identity = await client.query<{ db: string; usr: string }>(
    'select current_database() as db, current_user as usr'
  );
  console.log(`CONNECT OK db=${identity.rows[0]?.db} user=${identity.rows[0]?.usr}`);

  const tables = await client.query<{ table_schema: string; table_name: string }>(
    "select table_schema, table_name from information_schema.tables where table_schema in ('public','auth') order by 1,2"
  );
  console.log(
    `tables: ${tables.rows.map((row) => `${row.table_schema}.${row.table_name}`).join(', ')}`
  );
} catch (error) {
  console.error(`CONNECT FAILED: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
