import { pool } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const accounts = [
  { username: 'user_satu', password: 'UserSatu123' },
  { username: 'user_dua', password: 'UserDua123' }
];

try {
  for (const account of accounts) {
    const passwordHash = await hashPassword(account.password);

    await pool.query(
      `insert into public.users (username, password_hash, role, is_active)
       values ($1, $2, 'USER', true)
       on conflict (username) do update
         set password_hash = excluded.password_hash,
             role = 'USER',
             is_active = true`,
      [account.username, passwordHash]
    );

    console.log(`Akun uji '${account.username}' siap digunakan.`);
  }
} catch (error) {
  console.error(`Gagal membuat akun uji: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => undefined);
}
