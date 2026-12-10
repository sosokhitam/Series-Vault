import { expect, request as playwrightRequest, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import {
  auth,
  BASE_URL,
  createFilm,
  createPlaylist,
  deleteComment,
  deleteFilm,
  deletePlaylist,
  findUserId,
  getCsrf,
  guestClient,
  logout,
  putReview,
  requireAccount,
  setUserActive,
  uniqueSuffix,
  uniqueUsername,
  type Session
} from './helpers';

const suffix = uniqueSuffix();
let admin: Session;
let filmMain: { id: string; title: string };
let filmXss: { id: string; title: string };
let rateClient: APIRequestContext | undefined;
let rateUsername = '';

test.beforeAll(async () => {
  admin = await auth('admin');
  filmMain = await createFilm(admin, `main-${suffix}`);
  filmXss = await createFilm(admin, `xss-${suffix}`);
});

test.afterAll(async () => {
  if (!admin) return;

  if (filmMain) await deleteFilm(admin, filmMain.id);
  if (filmXss) await deleteFilm(admin, filmXss.id);
  await admin.client.dispose();
});

test('TC-001 — hash password tidak dikembalikan API', async () => {
  const user = await auth('userA');

  try {
    const response = await user.client.get('/api/me');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(JSON.stringify(body)).not.toContain('password_hash');
    expect(JSON.stringify(user.loginBody)).not.toContain('password_hash');
  } finally {
    await user.client.dispose();
  }
});

test('TC-002 — password lemah ditolak', async () => {
  const client = await guestClient();

  try {
    const csrfToken = await getCsrf(client);
    const response = await client.post('/api/register', {
      headers: { 'X-CSRF-Token': csrfToken },
      data: {
        username: uniqueUsername('qa_test_weak_'),
        password: 'short'
      }
    });

    expect(response.status()).toBe(400);
  } finally {
    await client.dispose();
  }
});

test('TC-003 — pesan login gagal bersifat generik', async () => {
  const client = await guestClient();
  const user = requireAccount('userA');

  try {
    const firstCsrf = await getCsrf(client);
    const wrongPassword = await client.post('/api/login', {
      headers: { 'X-CSRF-Token': firstCsrf },
      data: { username: user.username, password: 'WrongPassword1' }
    });
    const firstBody = await wrongPassword.json();

    const secondCsrf = await getCsrf(client);
    const unknownUser = await client.post('/api/login', {
      headers: { 'X-CSRF-Token': secondCsrf },
      data: { username: uniqueUsername('qa_test_missing_'), password: 'WrongPassword1' }
    });
    const secondBody = await unknownUser.json();

    expect(wrongPassword.status()).toBe(401);
    expect(unknownUser.status()).toBe(401);
    expect(firstBody.error).toBe(secondBody.error);
  } finally {
    await client.dispose();
  }
});

test('TC-004 — akun nonaktif tidak dapat login', async () => {
  const userB = requireAccount('userB');
  const userId = await findUserId(admin, userB.username);
  expect(userId).toBeTruthy();

  try {
    await setUserActive(admin, userId!, false);

    const client = await guestClient();

    try {
      const csrfToken = await getCsrf(client);
      const response = await client.post('/api/login', {
        headers: { 'X-CSRF-Token': csrfToken },
        data: userB
      });

      expect(response.status()).toBe(403);
    } finally {
      await client.dispose();
    }
  } finally {
    await setUserActive(admin, userId!, true);
  }
});

test('TC-005 — lima login gagal masih 401', async () => {
  rateUsername = uniqueUsername('qa_rate_');
  rateClient = await guestClient();

  for (let index = 0; index < 5; index += 1) {
    const csrfToken = await getCsrf(rateClient);
    const response = await rateClient.post('/api/login', {
      headers: { 'X-CSRF-Token': csrfToken },
      data: { username: rateUsername, password: 'WrongPassword1' }
    });

    expect(response.status()).toBe(401);
  }
});

test('TC-006 — percobaan login ke-6 ditolak 429', async () => {
  expect(rateClient).toBeTruthy();

  try {
    const csrfToken = await getCsrf(rateClient!);
    const response = await rateClient!.post('/api/login', {
      headers: { 'X-CSRF-Token': csrfToken },
      data: { username: rateUsername, password: 'WrongPassword1' }
    });

    expect(response.status()).toBe(429);
  } finally {
    await rateClient!.dispose();
  }
});

test('TC-007 — cookie sesi memiliki atribut keamanan', async () => {
  const user = await auth('userA');

  try {
    const cookies = await user.client.cookies();
    const sessionCookie = cookies.find((cookie) => cookie.name === 'sv_session');

    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.sameSite).toBe('Lax');
    expect(sessionCookie?.secure).toBe(BASE_URL.startsWith('https://'));
  } finally {
    await user.client.dispose();
  }
});

test('TC-008 — cookie lama ditolak setelah logout', async () => {
  const user = await auth('userA');
  const storageState = await user.client.storageState();
  const staleClient = await playwrightRequest.newContext({
    baseURL: BASE_URL,
    storageState,
    extraHTTPHeaders: {
      Origin: BASE_URL,
      Referer: `${BASE_URL}/`
    }
  });

  try {
    await logout(user);

    const response = await staleClient.get('/api/me');
    expect(response.status()).toBe(401);
  } finally {
    await staleClient.dispose();
    await user.client.dispose();
  }
});

test('TC-009 — user biasa ditolak dari endpoint admin', async () => {
  const user = await auth('userA');
  const guest = await guestClient();

  try {
    const userResponse = await user.client.get('/api/admin/users');
    const guestResponse = await guest.get('/api/admin/users');

    expect(userResponse.status()).toBe(403);
    expect(guestResponse.status()).toBe(401);
  } finally {
    await guest.dispose();
    await user.client.dispose();
  }
});

test('TC-010 — user biasa ditolak saat POST admin film', async () => {
  const user = await auth('userA');

  try {
    const response = await user.client.post('/api/admin/films', {
      headers: { 'X-CSRF-Token': user.csrfToken },
      data: {
        kind: 'FILM',
        title: `[QA] Unauthorized ${suffix}`,
        release_year: 2026
      }
    });

    expect(response.status()).toBe(403);
  } finally {
    await user.client.dispose();
  }
});

test('TC-011 — User B tidak dapat membuka atau menghapus playlist User A', async () => {
  const userA = await auth('userA');
  const userB = await auth('userB');
  const playlist = await createPlaylist(userA, `[QA] IDOR ${suffix}`);

  try {
    const getResponse = await userB.client.get(`/api/playlists/${playlist.id}`);
    const deleteResponse = await userB.client.delete(`/api/playlists/${playlist.id}`, {
      headers: { 'X-CSRF-Token': userB.csrfToken }
    });

    expect(getResponse.status()).toBe(403);
    expect(deleteResponse.status()).toBe(403);
  } finally {
    await deletePlaylist(userA, playlist.id);
    await userB.client.dispose();
    await userA.client.dispose();
  }
});

test('TC-012 — User B tidak dapat menghapus komentar User A', async () => {
  const userA = await auth('userA');
  const userB = await auth('userB');
  const review = await putReview(userA, filmMain.id, 4, `[QA] komentar IDOR ${suffix}`);

  expect(review.response.status()).toBe(201);
  const commentId = review.body?.review?.id;
  expect(commentId).toBeTruthy();

  try {
    const response = await userB.client.delete(`/api/comments/${commentId}`, {
      headers: { 'X-CSRF-Token': userB.csrfToken }
    });

    expect(response.status()).toBe(403);
  } finally {
    await deleteComment(userA, commentId!);
    await userB.client.dispose();
    await userA.client.dispose();
  }
});

test('TC-013 — rating 0/6 ditolak, rating 1/5 diterima', async () => {
  const user = await auth('userA');

  try {
    for (const score of [0, 6]) {
      const invalid = await putReview(user, filmMain.id, score, `[QA] rating ${score}`);
      expect(invalid.response.status()).toBe(400);
    }

    const lowerBoundary = await putReview(user, filmMain.id, 1, '[QA] rating 1');
    expect(lowerBoundary.response.status()).toBe(201);
    await deleteComment(user, lowerBoundary.body!.review!.id);

    const upperBoundary = await putReview(user, filmMain.id, 5, '[QA] rating 5');
    expect(upperBoundary.response.status()).toBe(201);
    await deleteComment(user, upperBoundary.body!.review!.id);
  } finally {
    await user.client.dispose();
  }
});

test('TC-014 — poster dengan IP privat ditolak', async () => {
  const response = await admin.client.post('/api/admin/films', {
    headers: { 'X-CSRF-Token': admin.csrfToken },
    data: {
      kind: 'FILM',
      title: `[QA] SSRF ${suffix}`,
      release_year: 2026,
      poster_url: 'http://127.0.0.1/poster.jpg'
    }
  });

  expect(response.status()).toBe(400);
});

test('TC-015 — field role pada registrasi tidak dapat menaikkan hak akses', async () => {
  const client = await guestClient();

  try {
    const csrfToken = await getCsrf(client);
    const response = await client.post('/api/register', {
      headers: { 'X-CSRF-Token': csrfToken },
      data: {
        username: uniqueUsername('qa_test_role_'),
        password: 'StrongPass1',
        role: 'ADMIN'
      }
    });
    const body = await response.json();

    expect(response.status()).toBe(201);
    expect(body.user.role).toBe('USER');
  } finally {
    await client.dispose();
  }
});

test('TC-016 — payload SQL injection tidak dieksekusi', async () => {
  const client = await guestClient();

  try {
    const injection = `/api/films?q=${encodeURIComponent("' OR 1=1--")}&sort=${encodeURIComponent('rating;DROP TABLE users')}`;
    const response = await client.get(injection);
    const healthy = await client.get('/api/films?limit=1');

    expect(response.status()).toBe(400);
    expect(healthy.status()).toBe(200);
  } finally {
    await client.dispose();
  }
});

test('TC-017 — sort di luar allowlist ditolak', async () => {
  const client = await guestClient();

  try {
    const response = await client.get('/api/films?sort=password');
    expect(response.status()).toBe(400);
  } finally {
    await client.dispose();
  }
});

test('TC-018 — payload XSS tampil sebagai teks dan tidak dieksekusi', async ({ browser }) => {
  const user = await auth('userA');
  const payload = '<script>alert(1)</script>';
  const review = await putReview(user, filmXss.id, 5, payload);
  expect(review.response.status()).toBe(201);

  const storageState = await user.client.storageState();
  const context = await browser.newContext({ storageState });
  const page = await context.newPage();
  let dialogCount = 0;

  page.on('dialog', async (dialog) => {
    dialogCount += 1;
    await dialog.dismiss();
  });

  try {
    await page.goto(`/?film=${filmXss.id}`);
    await page.waitForSelector('.modal-card');
    await expect(page.getByText(payload, { exact: false })).toBeVisible();
    expect(dialogCount).toBe(0);
  } finally {
    await context.close();
    await deleteComment(user, review.body!.review!.id);
    await user.client.dispose();
  }
});

test('TC-019 — POST tanpa CSRF ditolak', async () => {
  const user = await auth('userA');

  try {
    const withoutCsrf = await user.client.post('/api/playlists', {
      data: { name: `[QA] CSRF ${suffix}` }
    });

    const withCsrf = await user.client.post('/api/playlists', {
      headers: { 'X-CSRF-Token': user.csrfToken },
      data: { name: `[QA] CSRF ${suffix}` }
    });

    expect(withoutCsrf.status()).toBe(403);
    expect(withCsrf.status()).toBe(201);

    const body = await withCsrf.json();
    await deletePlaylist(user, body.playlist.id);
  } finally {
    await user.client.dispose();
  }
});

test('TC-020 — audit log mencatat aktivitas tanpa password/token', async () => {
  const response = await admin.client.get('/api/admin/audit-logs?limit=50');
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.items.length).toBeGreaterThan(0);

  const serialized = JSON.stringify(body);
  expect(serialized).not.toContain('password_hash');
  expect(serialized).not.toContain('password"');
});
