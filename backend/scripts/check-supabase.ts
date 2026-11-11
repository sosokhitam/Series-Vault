import { createClient } from '@supabase/supabase-js';
import { env } from '../src/config/env.js';

const client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const { data, error } = await client.auth.admin.listUsers({ page: 1, perPage: 1 });

if (error) {
  console.error(`Supabase connection failed: ${error.message}`);
  process.exit(1);
}

console.log(
  `Supabase OK (${env.SUPABASE_URL}) — sample users fetched: ${data.users.length}`
);
