import { pool } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const [usernameArg, passwordArg] = process.argv.slice(2);

if (!usernameArg || !passwordArg) {
  console.error('Usage: npm run create:admin -- <username> <password>');
  process.exit(1);
}

const username = usernameArg.trim().toLowerCase();

if (!/^[a-z0-9_]{3,24}$/.test(username)) {
  console.error('Username harus 3-24 karakter: huruf, angka, atau underscore.');
  process.exit(1);
}

if (passwordArg.length < 8) {
  console.error('Password minimal 8 karakter.');
  process.exit(1);
}

try {
  const passwordHash = await hashPassword(passwordArg);

  const { rows } = await pool.query<{ id: string; username: string }>(
    `insert into public.users (username, password_hash, role, is_active)
     values ($1, $2, 'ADMIN', true)
     on conflict (username) do update
       set password_hash = excluded.password_hash,
           role = 'ADMIN',
           is_active = true
     returning id, username`,
    [username, passwordHash]
  );

  console.log(`Admin '${rows[0]?.username}' siap digunakan.`);
} catch (error) {
  console.error(`Gagal membuat admin: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => undefined);
}
