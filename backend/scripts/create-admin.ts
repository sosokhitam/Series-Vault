import { supabaseAdmin } from '../src/lib/supabase.js';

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

const email = `${username}@seriesvault.local`;

const { data: existingProfile } = await supabaseAdmin
  .from('profiles')
  .select('id')
  .eq('username', username)
  .maybeSingle();

let userId = existingProfile?.id as string | undefined;

if (!userId) {
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: passwordArg,
    email_confirm: true,
    user_metadata: { username }
  });

  if (createError || !created.user) {
    console.error(`Gagal membuat user: ${createError?.message ?? 'unknown error'}`);
    process.exit(1);
  }

  userId = created.user.id;
}

const { error: upsertError } = await supabaseAdmin
  .from('profiles')
  .upsert({ id: userId, username, role: 'admin', is_active: true }, { onConflict: 'id' });

if (upsertError) {
  console.error(`Gagal menetapkan role admin: ${upsertError.message}`);
  process.exit(1);
}

console.log(`Admin '${username}' siap digunakan.`);
