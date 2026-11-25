import { pool } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const BASE = process.env.API_BASE ?? 'http://localhost:3000/api';
const ORIGIN = 'http://localhost:5173';
const suffix = Date.now().toString(36).slice(-6);
const userAName = `qa_a_${suffix}`;
const userBName = `qa_b_${suffix}`;
const adminName = `qa_adm_${suffix}`;
const password = 'QaUser2026!';

let cookie = '';
let csrf = '';
let failures = 0;
const userIds: string[] = [];
let playlistId = '';
let commentAId = '';
let commentBId = '';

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

async function login(username: string, userPassword: string) {
  cookie = '';
  csrf = '';
  await refreshCsrf();
  const response = await request('POST', '/login', { username, password: userPassword });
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

async function createUser(username: string, role: 'USER' | 'ADMIN') {
  const hash = await hashPassword(password);
  const { rows } = await pool.query<{ id: string }>(
    `insert into public.users (username, password_hash, role, is_active)
     values ($1, $2, $3, true) returning id`,
    [username, hash, role]
  );
  const id = rows[0]?.id ?? '';
  userIds.push(id);
  return id;
}

try {
  await createUser(userAName, 'USER');
  await createUser(userBName, 'USER');
  await createUser(adminName, 'ADMIN');

  const filmList = await request('GET', '/films?limit=1');
  const film = (filmList.json as { items?: Array<{ id?: string; title?: string }> } | null)?.items?.[0];
  const filmId = film?.id ?? '';

  check('katalog tersedia untuk user', filmList.status === 200 && filmId.length > 0, `status=${filmList.status}`);

  const loginA = await login(userAName, password);
  check('login user A', loginA.status === 200, `status=${loginA.status}`);

  const statsBefore = await request('GET', '/me/stats');
  check('statistik user awal', statsBefore.status === 200, `status=${statsBefore.status}`);

  const ratingMine = await request('GET', `/ratings/mine/${filmId}`);
  check('rating awal user null', ratingMine.status === 200 && (ratingMine.json as { score?: unknown }).score === null, `status=${ratingMine.status}`);

  const rate = await request('PUT', `/ratings/${filmId}`, { score: 5 });
  check(
    'user memberi rating',
    rate.status === 200 &&
      (rate.json as { score?: number }).score === 5 &&
      typeof (rate.json as { average_rating?: number }).average_rating === 'number',
    `status=${rate.status}`
  );

  const rateUpdate = await request('PUT', `/ratings/${filmId}`, { score: 3 });
  check('user mengubah rating', rateUpdate.status === 200 && (rateUpdate.json as { score?: number }).score === 3, `status=${rateUpdate.status}`);

  const invalidRating = await request('PUT', `/ratings/${filmId}`, { score: 99 });
  check('rating di luar 1-5 ditolak', invalidRating.status === 400, `status=${invalidRating.status}`);

  const playlistCreate = await request('POST', '/playlists', {
    name: `Playlist QA ${suffix}`,
    description: 'Playlist pengujian'
  });
  playlistId = (playlistCreate.json as { playlist?: { id?: string } } | null)?.playlist?.id ?? '';
  check('user membuat playlist', playlistCreate.status === 201 && playlistId.length > 0, `status=${playlistCreate.status}`);

  const addItem = await request('POST', `/playlists/${playlistId}/items`, { film_id: filmId });
  check('user menambah film ke playlist', addItem.status === 201, `status=${addItem.status}`);

  const playlistDetail = await request('GET', `/playlists/${playlistId}`);
  const playlistItems = (playlistDetail.json as { items?: unknown[] } | null)?.items ?? [];
  check('playlist berisi film', playlistDetail.status === 200 && playlistItems.length === 1, `status=${playlistDetail.status}`);

  resetSession();
  await login(userBName, password);

  const idorDetail = await request('GET', `/playlists/${playlistId}`);
  check('user B tidak bisa melihat playlist A', idorDetail.status === 403, `status=${idorDetail.status}`);

  const idorDelete = await request('DELETE', `/playlists/${playlistId}`);
  check('user B tidak bisa menghapus playlist A', idorDelete.status === 403, `status=${idorDelete.status}`);

  const commentB = await request('PUT', `/films/${filmId}/review`, {
    score: 4,
    body: 'Review user B'
  });
  commentBId = (commentB.json as { review?: { id?: string } } | null)?.review?.id ?? '';
  check('user B menulis review', commentB.status === 201 && commentBId.length > 0, `status=${commentB.status}`);

  resetSession();
  await login(userAName, password);

  const commentA = await request('PUT', `/films/${filmId}/review`, {
    score: 3,
    body: 'Review user A'
  });
  commentAId = (commentA.json as { review?: { id?: string } } | null)?.review?.id ?? '';
  check('user A menulis review', commentA.status === 201 && commentAId.length > 0, `status=${commentA.status}`);

  const comments = await request('GET', `/films/${filmId}/comments?limit=10`);
  const commentItems = (comments.json as { items?: unknown[] } | null)?.items ?? [];
  check('komentar publik tampil', comments.status === 200 && commentItems.length >= 2, `status=${comments.status} count=${commentItems.length}`);

  const reviewScores = commentItems.map(
    (item) => (item as { score?: unknown }).score
  );
  check(
    'review publik menyertakan rating',
    reviewScores.every((score) => typeof score === 'number'),
    `scores=${reviewScores.join(',')}`
  );

  const deleteOtherComment = await request('DELETE', `/comments/${commentBId}`);
  check('user A tidak bisa menghapus komentar B', deleteOtherComment.status === 403, `status=${deleteOtherComment.status}`);

  const reviewA = await request('GET', `/films/${filmId}/review`);
  const myReviewA = (reviewA.json as { review?: { id?: string } | null; score?: number } | null);
  check(
    'review user A terbaca',
    reviewA.status === 200 && myReviewA?.review?.id === commentAId && myReviewA?.score === 3,
    `status=${reviewA.status}`
  );

  const reviewConflict = await request('PUT', `/films/${filmId}/review`, {
    score: 4,
    body: 'Review konflik'
  });
  check('review kedua ditolak', reviewConflict.status === 409, `status=${reviewConflict.status}`);

  resetSession();
  await login(adminName, password);

  const adminDelete = await request('DELETE', `/comments/${commentAId}`);
  check('admin menghapus komentar user', adminDelete.status === 204, `status=${adminDelete.status}`);

  const audit = await request('GET', '/admin/audit-logs?action=admin.comment.delete&limit=5');
  const auditItems = (audit.json as { items?: unknown[] } | null)?.items ?? [];
  check('audit moderasi komentar tercatat', audit.status === 200 && auditItems.length >= 1, `status=${audit.status}`);

  resetSession();
  await login(userAName, password);

  const reviewAfterDelete = await request('GET', `/films/${filmId}/review`);
  const reviewAfterDeleteJson = reviewAfterDelete.json as { review?: unknown; score?: number } | null;
  check(
    'review bisa dibuat ulang setelah dihapus',
    reviewAfterDelete.status === 200 &&
      reviewAfterDeleteJson?.review === null &&
      reviewAfterDeleteJson?.score === 3,
    `status=${reviewAfterDelete.status}`
  );

  const newReview = await request('PUT', `/films/${filmId}/review`, {
    score: 4,
    body: 'Review baru user A'
  });
  check('user A mengirim review baru', newReview.status === 201, `status=${newReview.status}`);

  const duplicateReview = await request('PUT', `/films/${filmId}/review`, {
    score: 5,
    body: 'Review ketiga user A'
  });
  check('review baru kedua ditolak', duplicateReview.status === 409, `status=${duplicateReview.status}`);

  const statsAfter = await request('GET', '/me/stats');
  const stats = statsAfter.json as { playlists?: number; ratings?: number; comments?: number } | null;
  check(
    'statistik user terisi',
    statsAfter.status === 200 &&
      (stats?.playlists ?? 0) >= 1 &&
      (stats?.ratings ?? 0) >= 1 &&
      (stats?.comments ?? 0) >= 1,
    `status=${statsAfter.status}`
  );

  const removeItem = await request('DELETE', `/playlists/${playlistId}/items/${filmId}`);
  check('user menghapus film dari playlist', removeItem.status === 204, `status=${removeItem.status}`);

  const deletePlaylist = await request('DELETE', `/playlists/${playlistId}`);
  check('user menghapus playlist', deletePlaylist.status === 204, `status=${deletePlaylist.status}`);
  playlistId = '';

  const removeRating = await request('DELETE', `/ratings/${filmId}`);
  check('user menghapus rating', removeRating.status === 200, `status=${removeRating.status}`);
} catch (error) {
  failures += 1;
  console.error(`FAIL exception: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  if (playlistId) {
    await pool.query('delete from public.playlists where id = $1', [playlistId]).catch(() => undefined);
  }

  if (userIds.length > 0) {
    await pool.query(`delete from public.session where (sess->>'userId') = any($1::text[])`, [userIds]).catch(() => undefined);
    await pool.query('delete from public.users where id = any($1::uuid[])', [userIds]).catch(() => undefined);
  }

  await pool.end().catch(() => undefined);
}

if (failures > 0) {
  console.error(`\n${failures} pemeriksaan gagal.`);
  process.exit(1);
}

console.log('\nSemua pemeriksaan user lulus.');
