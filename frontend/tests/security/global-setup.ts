import { expect, request as playwrightRequest } from '@playwright/test';
import { BASE_URL, getCsrf, guestClient, login, requireAccount } from './helpers';

async function ensureUser(role: 'userA' | 'userB') {
  const account = requireAccount(role);
  const client = await playwrightRequest.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      Origin: BASE_URL,
      Referer: `${BASE_URL}/`
    }
  });

  try {
    const csrfToken = await getCsrf(client);
    const response = await client.post('/api/register', {
      headers: { 'X-CSRF-Token': csrfToken },
      data: account
    });

    if (response.status() === 409) {
      return;
    }

    expect(response.status(), await response.text()).toBe(201);
  } finally {
    await client.dispose();
  }
}

export default async function globalSetup() {
  await ensureUser('userA');
  await ensureUser('userB');

  const admin = requireAccount('admin');
  const client = await guestClient();

  try {
    await login(client, admin);
  } finally {
    await client.dispose();
  }
}
