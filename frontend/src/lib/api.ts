let csrfToken: string | null = null;

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function setCsrfToken(token: string) {
  csrfToken = token;
}

export function clearCsrfToken() {
  csrfToken = null;
}

async function getCsrfToken(force = false) {
  if (csrfToken && !force) {
    return csrfToken;
  }

  const response = await fetch('/api/csrf', { credentials: 'include' });

  if (!response.ok) {
    throw new Error('Gagal mengambil CSRF token');
  }

  const body = (await response.json()) as { csrfToken: string };
  csrfToken = body.csrfToken;
  return csrfToken;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (!SAFE_METHODS.has(method)) {
    headers.set('X-CSRF-Token', await getCsrfToken());
  }

  const send = () =>
    fetch(`/api${path}`, {
      credentials: 'include',
      ...init,
      method,
      headers
    });

  let response = await send();

  if (response.status === 403 && !SAFE_METHODS.has(method)) {
    headers.set('X-CSRF-Token', await getCsrfToken(true));
    response = await send();
  }

  const body = (await response.json().catch(() => null)) as
    | { error?: string }
    | T
    | null;

  if (!response.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && body.error
        ? body.error
        : `Request failed (${response.status})`;

    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('sv:unauthorized'));
    }

    throw new ApiError(message, response.status);
  }

  return body as T;
}
