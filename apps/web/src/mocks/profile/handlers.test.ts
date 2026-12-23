import { describe, expect, it } from 'vitest';

import { API_BASE_URL } from '../../api/baseUrl';
import { DEMO_ACCOUNT, DEMO_VISITOR, MOCK_DEMO_LOCKS } from '../auth/constants';
import { mockAuthState } from '../auth/state';

/** Parameters of {@link send}. */
interface SendParams {
  /** Method of the request. */
  method: 'GET' | 'PATCH' | 'POST';
  /** Route of the mocks, such as "/me". */
  route: string;
  /** Access token sent in `Authorization`, or none. */
  accessToken?: string;
  /** JSON body, or none. */
  body?: unknown;
}

/**
 * Sends a request to a route of the mocks, as the API client would.
 *
 * @param params The method, the route, the access token and the body.
 * @returns The status, the media type and the parsed body of the answer.
 */
async function send({ method, route, accessToken, body }: SendParams) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken !== undefined) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const response = await fetch(`${API_BASE_URL}${route}`, {
    method,
    headers,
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
 * Signs the demo account in on the mocks.
 *
 * @returns The access token of the session.
 */
async function signIn(): Promise<string> {
  const { body } = await send({
    method: 'POST',
    route: '/auth/login',
    body: { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password },
  });
  return String(body?.access_token);
}

/**
 * Opens a session of the shared demo account on the mocks, as « Essayer la démo » does.
 *
 * @returns The access token of the session.
 */
async function openDemo(): Promise<string> {
  const { body } = await send({ method: 'POST', route: '/auth/demo' });
  return String(body?.access_token);
}

/** Takes the password of the demo account away, as an account created with Google has none. */
function withoutPassword(): void {
  const [account] = mockAuthState.accounts;
  if (!account) {
    throw new Error('The demo account is missing');
  }
  account.password = '';
}

describe('GET /me of the mocks', () => {
  it('answers the profile of the account of the token', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({ method: 'GET', route: '/me', accessToken });

    expect(status).toBe(200);
    expect(body).toMatchObject({
      email: 'camille@maisonlumen.fr',
      name: 'Camille Roux',
      time_zone: 'Europe/Paris',
      password_changed_at: '2026-09-03T07:30:00Z',
      has_password: true,
      session_started_at: expect.any(String) as unknown,
    });
  });

  it('tells that an account created with Google has no password', async () => {
    const accessToken = await signIn();
    withoutPassword();

    const { body } = await send({ method: 'GET', route: '/me', accessToken });

    expect(body?.has_password).toBe(false);
  });

  it('refuses a request without a token, or with an unknown one', async () => {
    const withoutToken = await send({ method: 'GET', route: '/me' });
    const withUnknownToken = await send({ method: 'GET', route: '/me', accessToken: 'forged' });

    expect(withoutToken.status).toBe(401);
    expect(withoutToken.type).toBe('application/problem+json');
    expect(withoutToken.body).toMatchObject({
      type: 'https://fanal.issoufi.fr/problems/invalid-access-token',
    });
    expect(withUnknownToken.status).toBe(401);
  });
});

describe('PATCH /me of the mocks', () => {
  it('changes the profile and answers it', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'PATCH',
      route: '/me',
      accessToken,
      body: { name: ' Camille Roux-Lemaire ', email: 'C@Lumen.fr', time_zone: 'Indian/Comoro' },
    });

    expect(status).toBe(200);
    expect(body).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
      time_zone: 'Indian/Comoro',
    });
  });

  it('refuses a taken address with a 409, and changes nothing', async () => {
    await send({
      method: 'POST',
      route: '/auth/signup',
      body: {
        name: 'Inès Morel',
        email: 'ines@atelier-morel.fr',
        password: 'Atelier2026',
        workspace_name: 'Atelier Morel',
      },
    });
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'PATCH',
      route: '/me',
      accessToken,
      body: { name: 'Camille Roux-Lemaire', email: 'ines@atelier-morel.fr' },
    });

    expect(status).toBe(409);
    expect(body).toMatchObject({ type: 'https://fanal.issoufi.fr/problems/email-taken' });
    expect(mockAuthState.accounts[0]?.name).toBe('Camille Roux');
  });

  it.each(['ailleurs@example.com', DEMO_ACCOUNT.email])(
    'keeps the address of the shared demo account, against %s, and its other values',
    async (email) => {
      const accessToken = await openDemo();

      const { status, body } = await send({
        method: 'PATCH',
        route: '/me',
        accessToken,
        body: { name: 'Quelqu’un d’autre', email },
      });

      const profile = await send({ method: 'GET', route: '/me', accessToken });
      expect(status).toBe(403);
      expect(body).toMatchObject({
        type: 'https://fanal.issoufi.fr/problems/demo-account-locked',
        detail: MOCK_DEMO_LOCKS.email,
      });
      expect(profile.body).toMatchObject({ name: DEMO_VISITOR.name, email: DEMO_VISITOR.email });
    },
  );

  it('changes the name of the shared demo account, sent with its own address', async () => {
    const accessToken = await openDemo();

    const { status, body } = await send({
      method: 'PATCH',
      route: '/me',
      accessToken,
      body: { name: 'Visiteur', email: DEMO_VISITOR.email.toUpperCase() },
    });

    expect(status).toBe(200);
    expect(body).toMatchObject({ name: 'Visiteur', email: DEMO_VISITOR.email });
  });

  it('names the refused fields with the codes of the API', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'PATCH',
      route: '/me',
      accessToken,
      body: { name: '', time_zone: 'Europe/Lumen' },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([
      { field: 'name', code: 'string_too_short' },
      { field: 'time_zone', code: 'unknown_time_zone' },
    ]);
  });

  it('refuses a request without a token', async () => {
    const { status } = await send({ method: 'PATCH', route: '/me', body: { name: 'Camille' } });

    expect(status).toBe(401);
    expect(mockAuthState.accounts[0]?.name).toBe('Camille Roux');
  });
});

describe('POST /me/password of the mocks', () => {
  it('changes the password, which then signs in, and keeps the session of the call', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { current_password: 'Lanterne2026', new_password: 'Phare2027' },
    });
    const renewal = await send({ method: 'POST', route: '/auth/refresh' });
    const signIn2 = await send({
      method: 'POST',
      route: '/auth/login',
      body: { email: DEMO_ACCOUNT.email, password: 'Phare2027' },
    });

    expect(status).toBe(204);
    expect(body).toBeUndefined();
    expect(renewal.status).toBe(200);
    expect(signIn2.status).toBe(200);
  });

  it('refuses a wrong current password on its field', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { current_password: 'Lanterne2027', new_password: 'Phare2027' },
    });

    expect(status).toBe(422);
    expect(body).toMatchObject({
      type: 'https://fanal.issoufi.fr/problems/invalid-request',
      errors: [{ field: 'current_password', code: 'wrong_password' }],
    });
  });

  it('refuses a missing current password of an account that has one', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { new_password: 'Phare2027' },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([{ field: 'current_password', code: 'missing' }]);
    expect(mockAuthState.accounts[0]?.password).toBe('Lanterne2026');
  });

  it('lets an account without a password choose one, which then signs in', async () => {
    const accessToken = await signIn();
    withoutPassword();

    const { status } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { new_password: 'Phare2027' },
    });
    const profile = await send({ method: 'GET', route: '/me', accessToken });
    const signIn2 = await send({
      method: 'POST',
      route: '/auth/login',
      body: { email: DEMO_ACCOUNT.email, password: 'Phare2027' },
    });

    expect(status).toBe(204);
    expect(profile.body?.has_password).toBe(true);
    expect(signIn2.status).toBe(200);
    expect(signIn2.body).toMatchObject({ user: { has_password: true } });
  });

  it('keeps the shared demo account without a password', async () => {
    const accessToken = await openDemo();

    const { status, body } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { new_password: 'Phare2027' },
    });

    expect(status).toBe(403);
    expect(body).toMatchObject({
      type: 'https://fanal.issoufi.fr/problems/demo-account-locked',
      detail: MOCK_DEMO_LOCKS.password,
    });
  });

  it('refuses a new password that breaks a rule', async () => {
    const accessToken = await signIn();

    const { status, body } = await send({
      method: 'POST',
      route: '/me/password',
      accessToken,
      body: { current_password: 'Lanterne2026', new_password: 'phare' },
    });

    expect(status).toBe(422);
    expect(body?.errors).toEqual([{ field: 'new_password', code: 'string_too_short' }]);
    expect(mockAuthState.accounts[0]?.password).toBe('Lanterne2026');
  });

  it('refuses a request without a token', async () => {
    const { status } = await send({
      method: 'POST',
      route: '/me/password',
      body: { current_password: 'Lanterne2026', new_password: 'Phare2027' },
    });

    expect(status).toBe(401);
  });
});
