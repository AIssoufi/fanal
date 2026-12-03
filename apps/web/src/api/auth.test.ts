import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { ApiError } from './ApiError';
import { logIn, refreshSession, signUp } from './auth';

/** Sign-in of the demo account. */
const DEMO_LOGIN = { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password, remember: true };

/** Sign-up of a new account. */
const NEW_ACCOUNT = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspace_name: 'Atelier Morel',
};

describe('logIn', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens a session for the demo account', async () => {
    const session = await logIn(DEMO_LOGIN);

    expect(session).toMatchObject({
      access_token: 'mock-access-1',
      token_type: 'bearer',
      expires_in: 900,
      user: { email: 'camille@maisonlumen.fr', name: 'Camille Roux' },
      workspace: { name: 'Maison Lumen', role: 'admin' },
    });
  });

  it('sends the cookies, and never the access token of a session', async () => {
    openTestSession({ accessToken: 'secret-token' });
    // MSW rebuilds the requests it receives in Node and drops their credentials: read the request
    // as it leaves instead.
    const sendRequest = vi.spyOn(globalThis, 'fetch');

    await logIn(DEMO_LOGIN);

    const sent: unknown = sendRequest.mock.calls[0]?.[0];
    expect(sent).toBeInstanceOf(Request);
    expect((sent as Request).credentials).toBe('include');
    expect((sent as Request).headers.has('Authorization')).toBe(false);
  });

  it('throws the problem of a wrong password', async () => {
    const error: unknown = await logIn({ ...DEMO_LOGIN, password: 'Lanterne2027' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 401,
      problem: { type: 'https://fanal.issoufi.fr/problems/invalid-credentials' },
    });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => HttpResponse.error()));

    await expect(logIn(DEMO_LOGIN)).rejects.toBeInstanceOf(TypeError);
  });
});

describe('signUp', () => {
  it('creates the account, its workspace and a session', async () => {
    const session = await signUp(NEW_ACCOUNT);

    expect(session).toMatchObject({
      user: { email: 'ines@atelier-morel.fr', name: 'Inès Morel' },
      workspace: { name: 'Atelier Morel', role: 'admin' },
    });
  });

  it('throws the problem of a taken address', async () => {
    const error: unknown = await signUp({ ...NEW_ACCOUNT, email: DEMO_ACCOUNT.email }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toMatchObject({ status: 409 });
  });
});

describe('refreshSession', () => {
  it('renews the session of the cookie', async () => {
    await logIn(DEMO_LOGIN);

    await expect(refreshSession()).resolves.toMatchObject({ access_token: 'mock-access-2' });
  });

  it('throws a 401 without a cookie', async () => {
    await expect(refreshSession()).rejects.toMatchObject({ status: 401 });
  });
});
