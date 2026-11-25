import { pool } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const BASE = process.env.API_BASE ?? 'http://localhost:3000/api';
const ORIGIN = 'http://localhost:5173';
const suffix = Date.now().toString(36).slice(-6);
const adminUsername = `qaadmin_${suffix}`;
const adminPassword = 'QaAdmin2026!';
const userUsername = `qauser_${suffix}`;
const userPassword = 'QaUser2026!';

let cookie = '';
let csrf = '';
let failures = 0;
const createdUserIds: string[] = [];

type Json = Record<string, unknown> | null;

async function request(method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = { Origin: ORIGIN };

  if (cookie) headers.Cookie = cookie;
  if (csrf && method !== 'GET') headers['X-CSRF-Token'] = csrf;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const setCookie = response.headers.get('set-cookie');
  const match = setCookie ? /sv_session=[^;]+/.exec(setCookie) : null;
  if (match) cookie = match[0];

  const text = await response.text();
  let json: Json = null;

  if (text.length > 0) {
    try {
      json = JSON.parse(text) as Json;
    } catch {
      json = { raw: text };
    }
  }

  return { status: response.status, json };
}

async function refreshCsrf() {
  const response = await request('GET', '/csrf');
  csrf = String((response.json as { csrfToken?: string } | null)?.csrfToken ?? '');
}

async function login(username: string, password: string) {
  cookie = '';
  csrf = '';
  await refreshCsrf();
  const response = await request('POST', '/login', { username, password });
  const token = (response.json as { csrfToken?: string } | null)?.csrfToken;
  if (token) csrf = token;
  return response;
}

function resetSession() {
  cookie = '';
  csrf = '';
}

function check(name: string, condition: boolean, detail: string) {
  if (condition) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}: ${detail}`);
  }
}

let adminId = '';
let userId = '';
let filmId = '';

try {
  const adminHash = await hashPassword(adminPassword);
  const admin = await pool.query<{ id: string }>(
    `insert into public.users (username, password_hash, role, is_active)
     values ($1, $2, 'ADMIN', true) returning id`,
    [adminUsername, adminHash]
  );
  adminId = admin.rows[0]?.id ?? '';
  createdUserIds.push(adminId);

  const userHash = await hashPassword(userPassword);
  const user = await pool.query<{ id: string }>(
    `insert into public.users (username, password_hash, role, is_active)
     values ($1, $2, 'USER', true) returning id`,
    [userUsername, userHash]
  );
  userId = user.rows[0]?.id ?? '';
  createdUserIds.push(userId);

  const adminLogin = await login(adminUsername, adminPassword);
  check('admin login', adminLogin.status === 200, `status=${adminLogin.status}`);

  const stats = await request('GET', '/admin/stats');
  check('admin stats 200', stats.status === 200, `status=${stats.status}`);

  const users = await request('GET', '/admin/users');
  check(
    'admin dapat melihat daftar user',
    users.status === 200 &&
      Array.isArray((users.json as { items?: unknown[] } | null)?.items),
    `status=${users.status}`
  );

  const audit = await request('GET', '/admin/audit-logs?limit=5');
  check(
    'admin dapat melihat audit log',
    audit.status === 200 &&
      Array.isArray((audit.json as { items?: unknown[] } | null)?.items),
    `status=${audit.status}`
  );

  const badPoster = await request('POST', '/admin/films', {
    title: 'Film Poster Lokal',
    poster_url: 'http://127.0.0.1:5432/poster.jpg'
  });
  check('poster http/private ditolak', badPoster.status === 400, `status=${badPoster.status}`);

  const privateHttps = await request('POST', '/admin/films', {
    title: 'Film Poster Private',
    poster_url: 'https://192.168.1.10/poster.jpg'
  });
  check('poster IP privat https ditolak', privateHttps.status === 400, `status=${privateHttps.status}`);

  const quotePoster = await request('POST', '/admin/films', {
    title: 'Film Poster Quote',
    poster_url: 'https://images.example.com/pos"ter.jpg'
  });
  check('poster dengan kutip ditolak', quotePoster.status === 400, `status=${quotePoster.status}`);

  const created = await request('POST', '/admin/films', {
    kind: 'FILM',
    title: `Film QA ${suffix}`,
    synopsis: 'Film untuk pengujian admin.',
    genre: 'Drama',
    release_year: 2026,
    duration_minutes: 120,
    director: 'QA Director',
    cast: 'QA Actor, QA Actress',
    poster_url: 'https://images.example.com/poster.jpg',
    backdrop_url: 'https://images.example.com/backdrop.jpg'
  });
  const createdFilm = (created.json as { film?: { id?: string; cast_members?: string; backdrop_url?: string; average_rating?: number; rating_count?: number } } | null)?.film;
  filmId = createdFilm?.id ?? '';
  check('admin membuat film', created.status === 201 && filmId.length > 0, `status=${created.status}`);
  check(
    'cast & backdrop tersimpan',
    createdFilm?.cast_members === 'QA Actor, QA Actress' &&
      createdFilm?.backdrop_url === 'https://images.example.com/backdrop.jpg',
    `cast=${createdFilm?.cast_members} backdrop=${createdFilm?.backdrop_url}`
  );
  const publicList = await request('GET', `/films?q=Film QA ${suffix}`);
  const total = (publicList.json as { total?: number } | null)?.total ?? 0;
  check('film muncul di katalog publik', publicList.status === 200 && total >= 1, `total=${total}`);

  const detail = await request('GET', `/films/${filmId}`);
  const detailFilm = (detail.json as { film?: { average_rating?: number; rating_count?: number } } | null)
    ?.film;
  check('detail film publik', detail.status === 200, `status=${detail.status}`);
  check(
    'rating awal 0',
    detailFilm?.average_rating === 0 && detailFilm?.rating_count === 0,
    `avg=${detailFilm?.average_rating} count=${detailFilm?.rating_count}`
  );

  const updated = await request('PATCH', `/admin/films/${filmId}`, {
    title: `Film QA ${suffix} Updated`,
    cast: 'Updated Actor',
    backdrop_url: 'https://images.example.com/backdrop.jpg',
    poster_url: null
  });
  check('admin memperbarui film', updated.status === 200, `status=${updated.status}`);

  const deactivated = await request('PATCH', `/admin/users/${userId}/status`, {
    is_active: false
  });
  check('admin menonaktifkan user', deactivated.status === 200, `status=${deactivated.status}`);

  const adminTarget = await request('PATCH', `/admin/users/${adminId}/status`, {
    is_active: false
  });
  check('admin tidak dapat menonaktifkan admin', adminTarget.status === 403, `status=${adminTarget.status}`);

  resetSession();
  const inactiveLogin = await login(userUsername, userPassword);
  check('user nonaktif ditolak login', inactiveLogin.status === 403, `status=${inactiveLogin.status}`);

  resetSession();
  await login(adminUsername, adminPassword);
  const reactivated = await request('PATCH', `/admin/users/${userId}/status`, {
    is_active: true
  });
  check('admin mengaktifkan user kembali', reactivated.status === 200, `status=${reactivated.status}`);

  resetSession();
  const activeLogin = await login(userUsername, userPassword);
  check('user aktif login kembali', activeLogin.status === 200, `status=${activeLogin.status}`);

  const forbidden = await request('GET', '/admin/users');
  check('user biasa ditolak akses admin', forbidden.status === 403, `status=${forbidden.status}`);

  const forbiddenCreate = await request('POST', '/admin/films', { title: 'Tidak boleh' });
  check('user biasa tidak dapat membuat film', forbiddenCreate.status === 403, `status=${forbiddenCreate.status}`);

  resetSession();
  await login(adminUsername, adminPassword);

  const deleted = await request('DELETE', `/admin/films/${filmId}`);
  check('admin menghapus film', deleted.status === 204, `status=${deleted.status}`);
  filmId = '';

  const pagedAudit = await request('GET', '/admin/audit-logs?limit=2&offset=0');
  const pagedJson = pagedAudit.json as {
    items?: Array<Record<string, unknown>>;
    total?: number;
    actions?: string[];
  } | null;
  check(
    'audit pagination & total',
    pagedAudit.status === 200 &&
      Array.isArray(pagedJson?.items) &&
      (pagedJson?.items?.length ?? 0) <= 2 &&
      typeof pagedJson?.total === 'number' &&
      (pagedJson?.total ?? 0) >= (pagedJson?.items?.length ?? 0) &&
      Array.isArray(pagedJson?.actions),
    `status=${pagedAudit.status} total=${pagedJson?.total}`
  );

  const filteredAction = await request('GET', '/admin/audit-logs?action=admin.film.create&limit=10');
  const filteredActionItems =
    (filteredAction.json as { items?: Array<{ action?: string }> } | null)?.items ?? [];
  check(
    'audit filter aksi',
    filteredAction.status === 200 &&
      filteredActionItems.length > 0 &&
      filteredActionItems.every((item) => (item.action ?? '').includes('admin.film.create')),
    `status=${filteredAction.status} count=${filteredActionItems.length}`
  );

  const filteredActor = await request(
    'GET',
    `/admin/audit-logs?actor=${encodeURIComponent(adminUsername)}&limit=10`
  );
  const filteredActorItems =
    (filteredActor.json as { items?: Array<{ actor?: string | null }> } | null)?.items ?? [];
  check(
    'audit filter aktor',
    filteredActor.status === 200 &&
      filteredActorItems.length > 0 &&
      filteredActorItems.every((item) => item.actor === adminUsername),
    `status=${filteredActor.status} count=${filteredActorItems.length}`
  );

  const missing = await request('GET', `/films/${createdFilm?.id ?? ''}`);
  check('film terhapus dari katalog', missing.status === 404, `status=${missing.status}`);
} catch (error) {
  failures += 1;
  console.error(`FAIL exception: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  if (filmId) {
    await pool.query('delete from public.films where id = $1', [filmId]).catch(() => undefined);
  }

  if (createdUserIds.length > 0) {
    await pool
      .query(`delete from public.session where (sess->>'userId') = any($1::text[])`, [createdUserIds])
      .catch(() => undefined);
    await pool
      .query('delete from public.users where id = any($1::uuid[])', [createdUserIds])
      .catch(() => undefined);
  }

  await pool.end().catch(() => undefined);
}

if (failures > 0) {
  console.error(`\n${failures} pemeriksaan gagal.`);
  process.exit(1);
}

console.log('\nSemua pemeriksaan admin lulus.');
