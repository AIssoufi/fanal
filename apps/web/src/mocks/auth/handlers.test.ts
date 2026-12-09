import { describe, expect, it } from 'vitest';

import { API_BASE_URL } from '../../api/baseUrl';
import { DEMO_ACCOUNT, MOCK_GOOGLE_SIGN_UP } from './constants';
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

/**
 * Reads a route of the mocks, as the API client would.
 *
 * @param route Route of the API, such as `/auth/google/signup`.
 * @returns The status and the parsed body of the answer.
 */
async function read(route: string) {
  const response = await fetch(`${API_BASE_URL}${route}`);
  return {
    status: response.status,
    type: response.headers.get('Content-Type'),
    body: (await response.json()) as Record<string, unknown>,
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

describe('POST /auth/demo of the mocks', () => {
  it('opens a session of the demo visitor that ends with the browser', async () => {
    const { status, body } = await send({ route: '/auth/demo' });

    expect(status).toBe(200);
    expect(body).toMatchObject({
      access_token: 'mock-access-1',
      user: { email: 'demo@maisonlumen.fr', name: 'Visiteur Démo' },
      workspace: { name: 'Maison Lumen', role: 'editor', requires_review: false },
    });
    expect(mockAuthState.cookie).toBe('mock-refresh-1');
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(false);
  });

  it('answers 503 demo-unavailable without the demo visitor, as the API without demo data', async () => {
    mockAuthState.accounts = mockAuthState.accounts.filter(
      ({ email }) => email !== 'demo@maisonlumen.fr',
    );

    const { status, type, body } = await send({ route: '/auth/demo' });

    expect(status).toBe(503);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/demo-unavailable' });
    expect(mockAuthState.cookie).toBeUndefined();
  });

  it.each([
    { password: '', status: 422 },
    { password: 'Lanterne2026', status: 401 },
  ])('never signs the demo visitor in with the password $password', async (attempt) => {
    const { status } = await send({
      route: '/auth/login',
      body: { email: 'demo@maisonlumen.fr', password: attempt.password },
    });

    expect(status).toBe(attempt.status);
    expect(mockAuthState.cookie).toBeUndefined();
  });
});

describe('POST /auth/google of the mocks', () => {
  it('signs the demo account in at once and answers the page to come back to', async () => {
    const { status, body } = await send({
      route: '/auth/google',
      body: { remember: true, return_path: '/calendrier?vue=semaine' },
    });

    expect(status).toBe(200);
    expect(body).toEqual({ authorize_url: '/calendrier?vue=semaine' });
    expect(mockAuthState.cookie).toBe('mock-refresh-1');
    const session = await send({ route: '/auth/refresh' });
    expect(session.body).toMatchObject({ user: { email: DEMO_ACCOUNT.email } });
    expect(mockAuthState.refreshTokens.get('mock-refresh-2')?.persistent).toBe(true);
  });

  it.each([
    ['without a body', undefined],
    ['without a page', { remember: false }],
    ['with a page of another site', { return_path: '//evil.example' }],
    ['with a page that is not a path', { return_path: 'https://evil.example/' }],
    ['with a page of another type', { return_path: 12, remember: 'yes' }],
    ['with a body that is not an object', ['/brouillons']],
  ])('answers the dashboard %s, for a session that ends with the browser', async (_case, body) => {
    const { status, body: answer } = await send({ route: '/auth/google', body });

    expect(status).toBe(200);
    expect(answer).toEqual({ authorize_url: '/' });
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(false);
  });

  it('signs the account of the session expired dialog in again, without a password', async () => {
    const jade = {
      ...DEMO_ACCOUNT,
      id: 'jade',
      email: MOCK_GOOGLE_SIGN_UP.email,
      name: MOCK_GOOGLE_SIGN_UP.name,
      password: '',
    };
    mockAuthState.accounts.push(jade);

    const { status, body } = await send({
      route: '/auth/google',
      body: { remember: false, return_path: '/publier', email: ' Jade.Morel@gmail.com' },
    });

    expect(status).toBe(200);
    expect(body).toEqual({ authorize_url: '/publier' });
    const session = await send({ route: '/auth/refresh' });
    expect(session.body).toMatchObject({
      user: { id: 'jade', email: MOCK_GOOGLE_SIGN_UP.email, has_password: false },
    });
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(false);
  });

  it.each([
    [
      'an unknown address',
      'personne@maisonlumen.fr',
      '/publier',
      '/connexion?echec=erreur&retour=%2Fpublier',
    ],
    ['the shared demo account', 'demo@maisonlumen.fr', '/', '/connexion?echec=erreur'],
    ['an empty address', '', '//evil.example', '/connexion?echec=erreur'],
  ])(
    'answers the failure of the sign-in page for %s, without a session',
    async (_case, email, returnPath, page) => {
      const { status, body } = await send({
        route: '/auth/google',
        body: { return_path: returnPath, email },
      });

      expect(status).toBe(200);
      expect(body).toEqual({ authorize_url: page });
      expect(mockAuthState.cookie).toBeUndefined();
    },
  );

  it.each([null, 12, undefined])(
    'signs the demo account in for an address of another type, %j',
    async (email) => {
      const { body } = await send({ route: '/auth/google', body: { email } });

      expect(body).toEqual({ authorize_url: '/' });
      const session = await send({ route: '/auth/refresh' });
      expect(session.body).toMatchObject({
        user: { email: DEMO_ACCOUNT.email, has_password: true },
      });
    },
  );

  it('answers 503 google-sign-in-unavailable without the demo account', async () => {
    mockAuthState.accounts = mockAuthState.accounts.filter(
      ({ email }) => email !== DEMO_ACCOUNT.email,
    );

    const { status, type, body } = await send({ route: '/auth/google', body: {} });

    expect(status).toBe(503);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({
      type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable',
    });
    expect(mockAuthState.cookie).toBeUndefined();
  });
});

/** Step of the sign-up with Google that can be sent, Google having given the name. */
const GOOGLE_STEP = { workspace_name: ' Atelier Morel ', accept_terms: true };

/** Type of the problem of an expired sign-up with Google. */
const EXPIRED_TYPE = 'https://fanal.issoufi.fr/problems/google-sign-up-expired';

describe('GET /auth/google/signup of the mocks', () => {
  it('gives the Google account that waits from the start', async () => {
    const { status, body } = await read('/auth/google/signup');

    expect(status).toBe(200);
    expect(body).toEqual({ email: 'jade.morel@gmail.com', name: 'Jade Morel' });
  });

  it('answers 401 google-sign-up-expired once the account is created', async () => {
    mockAuthState.googleSignUp = undefined;

    const { status, type, body } = await read('/auth/google/signup');

    expect(status).toBe(401);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({ type: EXPIRED_TYPE });
  });
});

describe('POST /auth/google/signup of the mocks', () => {
  it('creates an account without a password, with the name of Google, and ends the step', async () => {
    const { status, body } = await send({ route: '/auth/google/signup', body: GOOGLE_STEP });

    expect(status).toBe(201);
    expect(body).toMatchObject({
      user: { email: MOCK_GOOGLE_SIGN_UP.email, name: 'Jade Morel' },
      workspace: { name: 'Atelier Morel', role: 'admin' },
    });
    expect(mockAuthState.googleSignUp).toBeUndefined();
    expect(mockAuthState.cookie).toBeDefined();
    const account = mockAuthState.accounts.find((item) => item.email === MOCK_GOOGLE_SIGN_UP.email);
    expect(account?.password).toBe('');
  });

  it('answers 401 google-sign-up-expired when the step is over', async () => {
    mockAuthState.googleSignUp = undefined;

    const { status, body } = await send({ route: '/auth/google/signup', body: GOOGLE_STEP });

    expect(status).toBe(401);
    expect(body).toMatchObject({ type: EXPIRED_TYPE });
  });

  it('takes the name typed when Google gave none', async () => {
    mockAuthState.googleSignUp = { email: 'sans.nom@gmail.com', name: null };

    const { status, body } = await send({
      route: '/auth/google/signup',
      body: { ...GOOGLE_STEP, name: ' Inès Morel ' },
    });

    expect(status).toBe(201);
    expect(body).toMatchObject({ user: { name: 'Inès Morel' } });
  });

  it('refuses an address that an account took meanwhile, and keeps the step', async () => {
    mockAuthState.googleSignUp = { email: DEMO_ACCOUNT.email, name: 'Camille Roux' };

    const { status, body } = await send({ route: '/auth/google/signup', body: GOOGLE_STEP });

    expect(status).toBe(409);
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/email-taken' });
    expect(mockAuthState.googleSignUp).toBeDefined();
  });

  it.each([
    ['refused', { workspace_name: 'Atelier Morel', accept_terms: false }],
    ['missing', { workspace_name: 'Atelier Morel' }],
    ['given as text', { workspace_name: 'Atelier Morel', accept_terms: 'true' }],
    ['null', { workspace_name: 'Atelier Morel', accept_terms: null }],
  ])('refuses terms %s with terms_not_accepted', async (_case, body) => {
    const answer = await send({ route: '/auth/google/signup', body });

    expect(answer.status).toBe(422);
    expect(answer.body?.errors).toEqual([{ field: 'accept_terms', code: 'terms_not_accepted' }]);
    expect(mockAuthState.googleSignUp).toBeDefined();
  });

  it('names each broken rule of the fields with the code of the API', async () => {
    const { status, body } = await send({
      route: '/auth/google/signup',
      body: { name: '  ', workspace_name: 'M'.repeat(121), accept_terms: true },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([
      { field: 'name', code: 'blank_name' },
      { field: 'workspace_name', code: 'string_too_long' },
    ]);
  });

  it('asks a name when Google gave none and the body has none', async () => {
    mockAuthState.googleSignUp = { email: 'sans.nom@gmail.com', name: null };

    const { status, body } = await send({ route: '/auth/google/signup', body: GOOGLE_STEP });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([{ field: 'name', code: 'blank_name' }]);
  });

  it.each([undefined, [], 'text'])('refuses the body %j as missing fields', async (body) => {
    const answer = await send({ route: '/auth/google/signup', body });

    expect(answer.status).toBe(422);
    expect(answer.body?.errors).toEqual([
      { field: 'workspace_name', code: 'missing' },
      { field: 'accept_terms', code: 'terms_not_accepted' },
    ]);
  });
});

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

/**
 * Asks the mocks for a password reset link of the demo account, and gives its token: the last
 * one the mocks numbered.
 *
 * @returns The token of the link.
 */
async function requestDemoLink(): Promise<string> {
  await send({ route: '/auth/password-reset', body: { email: DEMO_ACCOUNT.email } });
  return `mock-reset-${String(mockAuthState.tokenCount)}`;
}

describe('POST /auth/password-reset of the mocks', () => {
  it('answers 202 without a body, and replaces the link of the demo account', async () => {
    const answer = await send({
      route: '/auth/password-reset',
      body: { email: ' Camille@MaisonLumen.FR ' },
    });

    expect(answer).toEqual({ status: 202, type: null, body: undefined });
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
    expect(mockAuthState.resetLinks.get('mock-reset-demo')?.status).toBe('replaced');
  });

  it('answers the same for an address without an account, and hands nothing out', async () => {
    const answer = await send({
      route: '/auth/password-reset',
      body: { email: 'personne@maisonlumen.fr' },
    });

    expect(answer).toEqual({ status: 202, type: null, body: undefined });
    expect([...mockAuthState.resetLinks.keys()]).toEqual(['mock-reset-demo']);
  });

  it('refuses an incomplete address as the API does', async () => {
    const { status, type, body } = await send({
      route: '/auth/password-reset',
      body: { email: 'camille@maisonlumen' },
    });

    expect(status).toBe(422);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({ errors: [{ field: 'email', code: 'incomplete_email' }] });
  });

  it('refuses a request without a body', async () => {
    const { status, body } = await send({ route: '/auth/password-reset' });

    expect(status).toBe(422);
    expect(body).toMatchObject({ errors: [{ field: 'email', code: 'missing' }] });
  });
});

describe('POST /auth/password-reset/check of the mocks', () => {
  it('knows the link of the demo account from the start', async () => {
    const { status, body } = await send({
      route: '/auth/password-reset/check',
      body: { token: 'mock-reset-demo' },
    });

    expect(status).toBe(200);
    expect(body).toEqual({ email: 'camille@maisonlumen.fr' });
  });

  it('gives the address of the account of a link, which still works after', async () => {
    const token = await requestDemoLink();

    const first = await send({ route: '/auth/password-reset/check', body: { token } });
    const second = await send({ route: '/auth/password-reset/check', body: { token } });

    expect(first).toMatchObject({ status: 200, body: { email: 'camille@maisonlumen.fr' } });
    expect(second.status).toBe(200);
  });

  it('refuses an unknown link with a 400', async () => {
    const { status, type, body } = await send({
      route: '/auth/password-reset/check',
      body: { token: 'mock-reset-9' },
    });

    expect(status).toBe(400);
    expect(type).toBe('application/problem+json');
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/invalid-reset-link' });
  });

  it('refuses a link replaced by a newer request', async () => {
    const token = await requestDemoLink();
    await requestDemoLink();

    const { status } = await send({ route: '/auth/password-reset/check', body: { token } });

    expect(status).toBe(400);
  });

  it('refuses an empty token with a 422', async () => {
    const { status, body } = await send({
      route: '/auth/password-reset/check',
      body: { token: '' },
    });

    expect(status).toBe(422);
    expect(body).toMatchObject({ errors: [{ field: 'token', code: 'string_too_short' }] });
  });
});

describe('POST /auth/password-reset/confirm of the mocks', () => {
  it('changes the password, which then signs in, and the link serves once', async () => {
    const token = await requestDemoLink();

    const confirm = await send({
      route: '/auth/password-reset/confirm',
      body: { token, password: 'Phare2027' },
    });
    const again = await send({
      route: '/auth/password-reset/confirm',
      body: { token, password: 'Phare2028' },
    });
    const oldLogin = await send({ route: '/auth/login', body: DEMO_LOGIN });
    const newLogin = await send({
      route: '/auth/login',
      body: { ...DEMO_LOGIN, password: 'Phare2027' },
    });

    expect(confirm).toEqual({ status: 204, type: null, body: undefined });
    expect(again.status).toBe(400);
    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
  });

  it('closes the session of the cookie', async () => {
    await send({ route: '/auth/login', body: DEMO_LOGIN });
    const token = await requestDemoLink();

    await send({ route: '/auth/password-reset/confirm', body: { token, password: 'Phare2027' } });
    const renewal = await send({ route: '/auth/refresh' });

    expect(renewal.status).toBe(401);
  });

  it('refuses a password that breaks a rule, and keeps the link', async () => {
    const token = await requestDemoLink();

    const { status, body } = await send({
      route: '/auth/password-reset/confirm',
      body: { token, password: 'phare2027' },
    });

    expect(status).toBe(422);
    expect(body).toMatchObject({ errors: [{ field: 'password', code: 'password_rules' }] });
    expect(mockAuthState.resetLinks.get(token)?.status).toBe('active');
  });

  it('refuses an unknown link with a 400', async () => {
    const { status, body } = await send({
      route: '/auth/password-reset/confirm',
      body: { token: 'mock-reset-9', password: 'Phare2027' },
    });

    expect(status).toBe(400);
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/invalid-reset-link' });
  });
});
