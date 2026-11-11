import { createClient } from '@supabase/supabase-js';
import { env } from '../src/config/env.js';

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const suffix = Date.now().toString(36).slice(-6);
const userAUsername = `rlsca_${suffix}`;
const userBUsername = `rlscb_${suffix}`;
const password = `RlsCheck_${suffix}Aa1`;
const seriesTitle = `RLS Check ${suffix}`;

type RestResult = { status: number; json: unknown };

async function rest(
  path: string,
  options: { method?: string; token?: string; body?: unknown; prefer?: string } = {}
): Promise<RestResult> {
  const headers: Record<string, string> = { apikey: env.SUPABASE_ANON_KEY };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.prefer) {
    headers.Prefer = options.prefer;
  }

  const response = await fetch(`${env.SUPABASE_URL}/rest/v1${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });

  const text = await response.text();
  let json: unknown = null;

  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }

  return { status: response.status, json };
}

async function signIn(username: string) {
  const client = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data, error } = await client.auth.signInWithPassword({
    email: `${username}@seriesvault.local`,
    password
  });

  if (error || !data.session) {
    throw new Error(`Login ${username} gagal: ${error?.message ?? 'no session'}`);
  }

  return data.session.access_token;
}

let failures = 0;

function check(name: string, condition: boolean, detail: string) {
  if (condition) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}: ${detail}`);
  }
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

const userIds: string[] = [];
let seriesId: string | null = null;

try {
  const createdA = await admin.auth.admin.createUser({
    email: `${userAUsername}@seriesvault.local`,
    password,
    email_confirm: true,
    user_metadata: { username: userAUsername }
  });

  if (createdA.error || !createdA.data.user) {
    throw new Error(`Gagal membuat user A: ${createdA.error?.message ?? 'unknown'}`);
  }

  const userAId = createdA.data.user.id;
  userIds.push(userAId);

  const createdB = await admin.auth.admin.createUser({
    email: `${userBUsername}@seriesvault.local`,
    password,
    email_confirm: true,
    user_metadata: { username: userBUsername }
  });

  if (createdB.error || !createdB.data.user) {
    throw new Error(`Gagal membuat user B: ${createdB.error?.message ?? 'unknown'}`);
  }

  const userBId = createdB.data.user.id;
  userIds.push(userBId);

  const { data: series, error: seriesError } = await admin
    .from('series')
    .insert({ title: seriesTitle })
    .select('id')
    .single<{ id: string }>();

  if (seriesError || !series) {
    throw new Error(`Gagal membuat series: ${seriesError?.message ?? 'unknown'}`);
  }

  seriesId = series.id;

  const tokenA = await signIn(userAUsername);
  const tokenB = await signIn(userBUsername);

  const ownProfiles = await rest('/profiles?select=id,username', { token: tokenA });
  const ownProfilesArray = asArray(ownProfiles.json);
  check(
    'user hanya melihat profil sendiri',
    ownProfiles.status === 200 &&
      ownProfilesArray.length === 1 &&
      (ownProfilesArray[0] as { id?: string }).id === userAId,
    `status=${ownProfiles.status} rows=${ownProfilesArray.length}`
  );

  const patchOther = await rest(`/profiles?id=eq.${userBId}&select=id`, {
    method: 'PATCH',
    token: tokenA,
    body: { username: `hacked_${suffix}` },
    prefer: 'return=representation'
  });
  check(
    'user tidak bisa mengubah profil user lain',
    patchOther.status === 200 && asArray(patchOther.json).length === 0,
    `status=${patchOther.status} rows=${asArray(patchOther.json).length}`
  );

  const patchRole = await rest(`/profiles?id=eq.${userAId}`, {
    method: 'PATCH',
    token: tokenA,
    body: { role: 'admin' }
  });
  check(
    'user tidak bisa menaikkan role sendiri',
    patchRole.status === 401 || patchRole.status === 403,
    `status=${patchRole.status}`
  );

  const foreignWatchlist = await rest('/watchlist', {
    method: 'POST',
    token: tokenA,
    body: { user_id: userBId, series_id: seriesId }
  });
  check(
    'user tidak bisa menulis watchlist user lain',
    foreignWatchlist.status >= 400,
    `status=${foreignWatchlist.status}`
  );

  const ownWatchlist = await rest('/watchlist', {
    method: 'POST',
    token: tokenA,
    body: { user_id: userAId, series_id: seriesId, status: 'want_to_watch', rating: 5 }
  });
  check(
    'user bisa menulis watchlist sendiri',
    ownWatchlist.status === 201,
    `status=${ownWatchlist.status}`
  );

  const watchlistB = await rest('/watchlist?select=id,user_id', { token: tokenB });
  check(
    'user B tidak melihat watchlist user A',
    watchlistB.status === 200 && asArray(watchlistB.json).length === 0,
    `status=${watchlistB.status} rows=${asArray(watchlistB.json).length}`
  );

  const watchlistA = await rest('/watchlist?select=id,user_id', { token: tokenA });
  check(
    'user A melihat watchlist sendiri',
    watchlistA.status === 200 && asArray(watchlistA.json).length === 1,
    `status=${watchlistA.status} rows=${asArray(watchlistA.json).length}`
  );

  const anonProfiles = await rest('/profiles?select=id');
  check(
    'anon tidak bisa membaca profiles',
    anonProfiles.status === 401 || anonProfiles.status === 403,
    `status=${anonProfiles.status}`
  );

  const anonSeries = await rest('/series?select=id&limit=1');
  check(
    'anon bisa membaca katalog series',
    anonSeries.status === 200,
    `status=${anonSeries.status}`
  );
} catch (error) {
  failures += 1;
  console.error(`FAIL exception: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  for (const userId of userIds) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      console.error(`Cleanup user gagal: ${error.message}`);
    }
  }

  if (seriesId) {
    const { error } = await admin.from('series').delete().eq('id', seriesId);
    if (error) {
      console.error(`Cleanup series gagal: ${error.message}`);
    }
  }
}

if (failures > 0) {
  console.error(`\n${failures} pemeriksaan gagal.`);
  process.exit(1);
}

console.log('\nSemua pemeriksaan RLS lulus.');
