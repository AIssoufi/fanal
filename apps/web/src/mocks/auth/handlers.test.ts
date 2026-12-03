import { describe, expect, it } from 'vitest';

import { API_BASE_URL } from '../../api/baseUrl';
import { DEMO_ACCOUNT } from './constants';
import { mockAuthState } from './state';

/**
 * Sends a request to a route of the mocks, as the API client would.
 *
 * @param params The route and the JSON body.
 * @returns The status and the parsed body of the answer.
 */
async function send({ route, body }: { route: string; body?: unknown }) {
  const response = await fetch(`${API_BASE_URL}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    type: response.headers.get('Content-Type'),
    body: text === '' ? undefined : (JSON.parse(text) as Record<string, unknown>),
  };
}

/** Sign-in of the demo account. */
const DEMO_LOGIN = { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password };

/** Sign-up of a new account, with blanks and capitals the API drops. */
const NEW_ACCOUNT = {
  name: ' Inès Morel ',
  email: ' Ines@Atelier-Morel.fr ',
  password: 'Atelier2026',
  workspace_name: 'Atelier Morel',
};

describe('POST /auth/login of the mocks', () => {
  it('signs the demo account in, in any case', async () => {
    const { status, body } = await send({
      route: '/auth/login',
      body: { ...DEMO_LOGIN, email: ' Camille@MaisonLumen.FR ' },
    });

    expect(status).toBe(200);
    expect(body).toMatchObject({ user: { name: 'Camille Roux' } });
    expect(mockAuthState.cookie).toBe('mock-refresh-1');
  });

  it('keeps the choice to stay signed in', async () => {
    await send({ route: '/auth/login', body: { ...DEMO_LOGIN, remember: true } });

    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(true);
  });

  it('refuses a wrong password as the API does', async () => {
    const { status, type, body } = await send({
      route: '/auth/login',
      body: { ...DEMO_LOGIN, password: 'lanterne2026' },
    });

    expect(status).toBe(401);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/invalid-credentials' });
    expect(mockAuthState.cookie).toBeUndefined();
  });

  it('names the refused fields of an invalid body', async () => {
    const { status, body } = await send({
      route: '/auth/login',
      body: { email: 'a'.repeat(321), password: '' },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([
      { field: 'email', code: 'string_too_long' },
      { field: 'password', code: 'string_too_short' },
    ]);
  });

  it('refuses a body that is not JSON', async () => {
    const { status, body } = await send({ route: '/auth/login' });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([
      { field: 'email', code: 'missing' },
      { field: 'password', code: 'missing' },
    ]);
  });
});

describe('POST /auth/signup of the mocks', () => {
  it('creates an account that can sign in', async () => {
    const created = await send({ route: '/auth/signup', body: NEW_ACCOUNT });
    const login = await send({
      route: '/auth/login',
      body: { email: 'ines@atelier-morel.fr', password: 'Atelier2026' },
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      user: { email: 'ines@atelier-morel.fr', name: 'Inès Morel' },
      workspace: { name: 'Atelier Morel', role: 'admin' },
    });
    expect(login.status).toBe(200);
  });

  it('refuses a taken address', async () => {
    const { status, body } = await send({
      route: '/auth/signup',
      body: { ...NEW_ACCOUNT, email: 'CAMILLE@maisonlumen.fr' },
    });

    expect(status).toBe(409);
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/email-taken' });
  });

  it('names each broken rule with the code of the API', async () => {
    const { status, body } = await send({
      route: '/auth/signup',
      body: { name: '  ', email: 'camille@lumen', password: 'lanterne', workspace_name: 7 },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([
      { field: 'name', code: 'blank_name' },
      { field: 'email', code: 'incomplete_email' },
      { field: 'password', code: 'password_rules' },
      { field: 'workspace_name', code: 'string_type' },
    ]);
  });
});

describe('POST /auth/refresh of the mocks', () => {
  it('replaces the refresh token at each renewal', async () => {
    await send({ route: '/auth/login', body: DEMO_LOGIN });

    const { status, body } = await send({ route: '/auth/refresh' });

    expect(status).toBe(200);
    expect(body).toMatchObject({ access_token: 'mock-access-2' });
    expect(mockAuthState.cookie).toBe('mock-refresh-2');
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.status).toBe('replaced');
  });

  it('closes every session when a replaced token comes back', async () => {
    await send({ route: '/auth/login', body: DEMO_LOGIN });
    await send({ route: '/auth/refresh' });
    mockAuthState.cookie = 'mock-refresh-1';

    const replayed = await send({ route: '/auth/refresh' });
    mockAuthState.cookie = 'mock-refresh-2';
    const next = await send({ route: '/auth/refresh' });

    expect(replayed.status).toBe(401);
    expect(replayed.body).toMatchObject({
      type: 'https://fanal.issoufi.fr/problems/invalid-session',
    });
    expect(next.status).toBe(401);
  });

  it('refuses a renewal without a cookie', async () => {
    const { status } = await send({ route: '/auth/refresh' });

    expect(status).toBe(401);
  });

  it('refuses an unknown token and drops it', async () => {
    mockAuthState.cookie = 'forged';

    const { status } = await send({ route: '/auth/refresh' });

    expect(status).toBe(401);
    expect(mockAuthState.cookie).toBeUndefined();
  });
});

describe('POST /auth/logout of the mocks', () => {
  it('closes the session of the cookie', async () => {
    await send({ route: '/auth/login', body: DEMO_LOGIN });

    const logout = await send({ route: '/auth/logout' });
    mockAuthState.cookie = 'mock-refresh-1';
    const renewal = await send({ route: '/auth/refresh' });

    expect(logout).toEqual({ status: 204, type: null, body: undefined });
    expect(renewal.status).toBe(401);
  });

  it('answers 204 without a cookie', async () => {
    await expect(send({ route: '/auth/logout' })).resolves.toMatchObject({ status: 204 });
  });
});
