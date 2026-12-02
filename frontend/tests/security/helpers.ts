import { expect, request as playwrightRequest } from '@playwright/test';
import type { APIRequestContext, APIResponse } from '@playwright/test';

export const BASE_URL = process.env.QA_BASE_URL ?? 'https://seriesvault.subekk.my.id';

export type QaRole = 'admin' | 'userA' | 'userB';

type Account = {
  username: string;
  password: string;
};

type LoginResponse = {
  user: {
    id: string;
    username: string;
    role: 'USER' | 'ADMIN';
  };
  csrfToken: string;
};

export type Session = {
  client: APIRequestContext;
  csrfToken: string;
  user: LoginResponse['user'];
  loginHeaders: Record<string, string>;
  loginBody: LoginResponse;
};

export function requireAccount(role: QaRole): Account {
  const prefix =
    role === 'admin'
      ? 'QA_ADMIN'
      : role === 'userA'
        ? 'QA_USER_A'
        : 'QA_USER_B';

  const username = process.env[`${prefix}_USERNAME`];
  const password = process.env[`${prefix}_PASSWORD`];

  if (!username || !password) {
    throw new Error(`Environment ${prefix}_USERNAME / ${prefix}_PASSWORD belum diisi.`);
  }

  return { username, password };
}

export async function guestClient(storageState?: Awaited<ReturnType<APIRequestContext['storageState']>>) {
  return playwrightRequest.newContext({
    baseURL: BASE_URL,
    storageState,
    extraHTTPHeaders: {
      Origin: BASE_URL,
      Referer: `${BASE_URL}/`
    }
  });
}

async function readJson<T>(response: APIResponse): Promise<T | null> {
  return (await response.json().catch(() => null)) as T | null;
}

export async function getCsrf(client: APIRequestContext) {
  const response = await client.get('/api/csrf');
  expect(response.ok()).toBeTruthy();
  const body = await readJson<{ csrfToken: string }>(response);
  expect(body?.csrfToken).toBeTruthy();
  return body!.csrfToken;
}

export async function login(client: APIRequestContext, account: Account) {
  const csrfToken = await getCsrf(client);
  const response = await client.post('/api/login', {
    headers: { 'X-CSRF-Token': csrfToken },
    data: account
  });
  const body = await readJson<LoginResponse>(response);

  if (!response.ok() || !body) {
    throw new Error(
      `Login QA gagal untuk ${account.username}: ${response.status()} ${JSON.stringify(body)}`
    );
  }

  return {
    csrfToken: body.csrfToken,
    user: body.user,
    loginHeaders: response.headers(),
    loginBody: body
  };
}

export async function auth(role: QaRole): Promise<Session> {
  const client = await guestClient();
  const result = await login(client, requireAccount(role));

  return {
    client,
    ...result
  };
}

export async function logout(session: Session) {
  const response = await session.client.post('/api/logout', {
    headers: { 'X-CSRF-Token': session.csrfToken }
  });
  expect(response.status()).toBe(204);
}

export async function createFilm(session: Session, suffix: string) {
  const response = await session.client.post('/api/admin/films', {
    headers: { 'X-CSRF-Token': session.csrfToken },
    data: {
      kind: 'FILM',
      title: `[QA] Security Test ${suffix}`,
      synopsis: 'Film khusus pengujian keamanan otomatis.',
      genre: 'Drama',
      release_year: 2026,
      duration_minutes: 90,
      director: 'QA Test',
      cast: 'QA Test'
    }
  });
  const body = await readJson<{ film: { id: string; title: string } }>(response);
  expect(response.status(), JSON.stringify(body)).toBe(201);
  return body!.film;
}

export async function deleteFilm(session: Session, filmId: string) {
  const response = await session.client.delete(`/api/admin/films/${filmId}`, {
    headers: { 'X-CSRF-Token': session.csrfToken }
  });
  if (response.status() !== 204 && response.status() !== 404) {
    throw new Error(`Gagal menghapus film QA: ${response.status()}`);
  }
}

export async function createPlaylist(session: Session, name: string) {
  const response = await session.client.post('/api/playlists', {
    headers: { 'X-CSRF-Token': session.csrfToken },
    data: { name, description: 'Koleksi khusus pengujian keamanan.' }
  });
  const body = await readJson<{ playlist: { id: string; name: string } }>(response);
  expect(response.status(), JSON.stringify(body)).toBe(201);
  return body!.playlist;
}

export async function deletePlaylist(session: Session, playlistId: string) {
  const response = await session.client.delete(`/api/playlists/${playlistId}`, {
    headers: { 'X-CSRF-Token': session.csrfToken }
  });
  if (response.status() !== 204 && response.status() !== 404) {
    throw new Error(`Gagal menghapus playlist QA: ${response.status()}`);
  }
}

export async function putReview(
  session: Session,
  filmId: string,
  score: number,
  bodyText: string
) {
  const response = await session.client.put(`/api/films/${filmId}/review`, {
    headers: { 'X-CSRF-Token': session.csrfToken },
    data: { score, body: bodyText }
  });
  const body = await readJson<{
    review?: { id: string; body: string };
    error?: string;
  }>(response);

  return { response, body };
}

export async function deleteComment(session: Session, commentId: string) {
  const response = await session.client.delete(`/api/comments/${commentId}`, {
    headers: { 'X-CSRF-Token': session.csrfToken }
  });
  if (response.status() !== 204 && response.status() !== 404) {
    throw new Error(`Gagal menghapus komentar QA: ${response.status()}`);
  }
}

export async function findUserId(session: Session, username: string) {
  const response = await session.client.get('/api/admin/users');
  expect(response.ok()).toBeTruthy();
  const body = await readJson<{ items: { id: string; username: string }[] }>(response);
  return body?.items.find((item) => item.username === username)?.id ?? null;
}

export async function setUserActive(session: Session, userId: string, isActive: boolean) {
  const response = await session.client.patch(`/api/admin/users/${userId}/status`, {
    headers: { 'X-CSRF-Token': session.csrfToken },
    data: { is_active: isActive }
  });
  expect(response.status(), await response.text()).toBe(200);
}

export function uniqueSuffix() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function uniqueUsername(prefix: string) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.replace(
    /[^a-z0-9]/g,
    ''
  );
  const base = prefix.replace(/[^a-z0-9_]/g, '').slice(0, 24 - id.length);
  return `${base}${id}`;
}
