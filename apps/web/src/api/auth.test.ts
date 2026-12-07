import { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { mockAuthState } from '../mocks/auth/state';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { ApiError } from './ApiError';
import {
  checkPasswordResetLink,
  confirmPasswordReset,
  logIn,
  logOut,
  openDemoSession,
  passwordResetLinkQueryOptions,
  refreshSession,
  requestPasswordReset,
  signUp,
  startGoogleSignIn,
} from './auth';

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

describe('startGoogleSignIn', () => {
  it('answers the page where the sign-in goes on, a page of the app with the mocks', async () => {
    const answer = await startGoogleSignIn({ remember: false, return_path: '/brouillons' });

    expect(answer).toEqual({ authorize_url: '/brouillons' });
  });

  it('throws the problem of an API without the sign-in with Google', async () => {
    server.use(
      http.post(apiUrl('/auth/google'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable', status: 503 },
          { status: 503, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    const error: unknown = await startGoogleSignIn({ remember: false }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/auth/google'), () => HttpResponse.error()));

    await expect(startGoogleSignIn({ remember: true })).rejects.toBeInstanceOf(TypeError);
  });
});

describe('openDemoSession', () => {
  it('opens a session of the demo visitor', async () => {
    const session = await openDemoSession();

    expect(session).toMatchObject({
      token_type: 'bearer',
      user: { email: 'demo@maisonlumen.fr', name: 'Visiteur Démo' },
      workspace: { name: 'Maison Lumen', role: 'editor' },
    });
  });

  it('throws the problem of a demo without data', async () => {
    mockAuthState.accounts = mockAuthState.accounts.filter(
      ({ email }) => email !== 'demo@maisonlumen.fr',
    );

    const error: unknown = await openDemoSession().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 503,
      problem: { type: 'https://fanal.issoufi.fr/problems/demo-unavailable' },
    });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/auth/demo'), () => HttpResponse.error()));

    await expect(openDemoSession()).rejects.toBeInstanceOf(TypeError);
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

describe('logOut', () => {
  it('closes the session of the cookie, which then renews no more', async () => {
    await logIn(DEMO_LOGIN);

    await logOut();

    expect(mockAuthState.cookie).toBeUndefined();
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.status).toBe('closed');
    await expect(refreshSession()).rejects.toMatchObject({ status: 401 });
  });

  it('succeeds without a cookie', async () => {
    await expect(logOut()).resolves.toBeUndefined();
  });

  it('throws the server error of the API', async () => {
    server.use(http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 502 })));

    const error: unknown = await logOut().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/auth/logout'), () => HttpResponse.error()));

    await expect(logOut()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('requestPasswordReset', () => {
  it('resolves on the 202 without a body, and the mocks hand a link out', async () => {
    await expect(requestPasswordReset({ email: DEMO_ACCOUNT.email })).resolves.toBeUndefined();

    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
  });

  it('resolves the same for an address without an account', async () => {
    await expect(
      requestPasswordReset({ email: 'personne@maisonlumen.fr' }),
    ).resolves.toBeUndefined();
  });

  it('throws the 422 of an incomplete address', async () => {
    await expect(requestPasswordReset({ email: 'camille@' })).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'email', code: 'incomplete_email' }] },
    });
  });

  it('throws the 429 with its wait', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '1800' } },
        ),
      ),
    );

    await expect(requestPasswordReset({ email: DEMO_ACCOUNT.email })).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 1800,
    });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/auth/password-reset'), () => HttpResponse.error()));

    await expect(requestPasswordReset({ email: DEMO_ACCOUNT.email })).rejects.toBeInstanceOf(
      TypeError,
    );
  });
});

describe('checkPasswordResetLink', () => {
  it('gives the address of the account of a link', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    await expect(checkPasswordResetLink({ token: 'mock-reset-1' })).resolves.toEqual({
      email: 'camille@maisonlumen.fr',
    });
  });

  it('throws the 400 of an unknown link', async () => {
    const error: unknown = await checkPasswordResetLink({ token: 'mock-reset-9' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      problem: { type: 'https://fanal.issoufi.fr/problems/invalid-reset-link' },
    });
  });
});

describe('confirmPasswordReset', () => {
  it('resolves on the 204 without a body, and the new password signs in', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    await expect(
      confirmPasswordReset({ token: 'mock-reset-1', password: 'Phare2027' }),
    ).resolves.toBeUndefined();
    await expect(logIn({ ...DEMO_LOGIN, password: 'Phare2027' })).resolves.toMatchObject({
      user: { email: 'camille@maisonlumen.fr' },
    });
  });

  it('throws the 400 of a used link', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    await confirmPasswordReset({ token: 'mock-reset-1', password: 'Phare2027' });

    await expect(
      confirmPasswordReset({ token: 'mock-reset-1', password: 'Phare2028' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('throws the 422 of a password that breaks a rule', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    await expect(
      confirmPasswordReset({ token: 'mock-reset-1', password: 'phare' }),
    ).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'password', code: 'string_too_short' }] },
    });
  });
});

describe('passwordResetLinkQueryOptions', () => {
  it('keys the query by the token, and keeps it fresh', () => {
    const options = passwordResetLinkQueryOptions('mock-reset-1');

    expect(options.queryKey).toEqual(['password-reset-link', 'mock-reset-1']);
    expect(options.staleTime).toBe(Infinity);
  });

  it('reads the account of the link', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    const queryClient = new QueryClient();

    await expect(queryClient.query(passwordResetLinkQueryOptions('mock-reset-1'))).resolves.toEqual(
      { email: 'camille@maisonlumen.fr' },
    );
  });
});
