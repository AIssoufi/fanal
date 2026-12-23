import { afterEach, describe, expect, it, vi } from 'vitest';

import { API_BASE_URL } from '../../api/baseUrl';
import { sessionStore } from '../../api/session/store';
import {
  openDemoTestSession,
  openGoogleSignUpTestSession,
  openReviewedEditorTestSession,
  openSignUpTestSession,
  signInWithMocks,
  TEST_SIGN_UP,
} from '../../test/session';
import { PASSWORD_MAX_LENGTH } from '../../features/auth/constants/rules';
import { DEMO_ACCOUNT, MOCK_DEMO_LOCKS } from '../auth/constants';
import { mockAuthState } from '../auth/state';
import { mockTeamState } from '../team/state';
import { MOCK_DELETION_PROOF_LIFETIME_MS } from './constants';
import { findDeletionIssues, previewMockDeletion } from './deletion';

/** Parameters of {@link send}. */
interface SendParams {
  /** Method of the request, `POST` by default. */
  method?: 'GET' | 'POST';
  /** Route of the mocks. */
  route: string;
  /** Access token sent in `Authorization`, or none. */
  accessToken?: string;
  /** JSON body, or none. */
  body?: unknown;
}

/**
 * Sends a request to a route of the mocks.
 *
 * @param params The method, the route, the access token and the body.
 * @returns The status and the parsed body of the answer.
 */
async function send({ method = 'POST', route, accessToken, body }: SendParams) {
  const response = await fetch(`${API_BASE_URL}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken !== undefined && { Authorization: `Bearer ${accessToken}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text === '' ? undefined : (JSON.parse(text) as Record<string, unknown>),
  };
}

/**
 * Reads the access token of the session that the test opened.
 *
 * @returns The token, or `undefined` without a session.
 */
function readAccessToken(): string | undefined {
  return sessionStore.getState().session?.accessToken;
}

/**
 * Lists the addresses of the accounts of the mocks.
 *
 * @returns The addresses, in the order of the accounts.
 */
function listEmails(): string[] {
  return mockAuthState.accounts.map(({ email }) => email);
}

afterEach(() => {
  vi.useRealTimers();
});

describe('previewMockDeletion', () => {
  it('counts nobody else for an account that is missing from its team', () => {
    expect(previewMockDeletion({ account: DEMO_ACCOUNT, members: [] })).toEqual({
      workspace_name: 'Maison Lumen',
      other_members: 0,
      is_only_admin: false,
    });
  });
});

describe('findDeletionIssues', () => {
  it.each([
    ['no body', undefined],
    ['an empty body', {}],
    ['no password', { password: null }],
    ['a password', { password: 'Lanterne2026' }],
  ])('accepts %s', (_case, body) => {
    expect(findDeletionIssues(body)).toEqual([]);
  });

  it.each([
    ['an empty password', '', 'string_too_short'],
    ['a password that is too long', 'a'.repeat(PASSWORD_MAX_LENGTH + 1), 'string_too_long'],
    ['a password that is not text', 12, 'string_type'],
  ])('refuses %s', (_case, password, code) => {
    expect(findDeletionIssues({ password })).toEqual([{ field: 'password', code }]);
  });
});

describe('GET /me/deletion of the mocks', () => {
  it('refuses a request without a token', async () => {
    await expect(send({ method: 'GET', route: '/me/deletion' })).resolves.toMatchObject({
      status: 401,
    });
  });

  it('answers that someone is alone in their workspace', async () => {
    await openSignUpTestSession();
    const accessToken = readAccessToken();

    const { body } = await send({ method: 'GET', route: '/me/deletion', accessToken });

    expect(body).toEqual({
      workspace_name: 'Atelier Morel',
      other_members: 0,
      is_only_admin: false,
    });
  });

  it('answers that an editor leaves other members behind', async () => {
    await openReviewedEditorTestSession();
    const accessToken = readAccessToken();

    const { body } = await send({ method: 'GET', route: '/me/deletion', accessToken });

    expect(body).toEqual({
      workspace_name: 'Maison Lumen',
      other_members: 2,
      is_only_admin: false,
    });
  });
});

describe('POST /me/deletion of the mocks', () => {
  it('refuses a request without a token', async () => {
    await expect(send({ route: '/me/deletion', body: {} })).resolves.toMatchObject({
      status: 401,
    });
  });

  it('deletes the account, its sessions and its place in the team', async () => {
    await openSignUpTestSession();
    const accessToken = readAccessToken();
    const body = { password: TEST_SIGN_UP.password };
    await send({ method: 'GET', route: '/me/deletion', accessToken });

    await expect(send({ route: '/me/deletion', accessToken, body })).resolves.toEqual({
      status: 204,
      body: undefined,
    });

    expect(listEmails()).not.toContain(TEST_SIGN_UP.email);
    expect(mockTeamState.members.map(({ email }) => email)).not.toContain(TEST_SIGN_UP.email);
    await expect(send({ method: 'GET', route: '/me', accessToken })).resolves.toMatchObject({
      status: 401,
    });
    await expect(send({ route: '/auth/refresh' })).resolves.toMatchObject({ status: 401 });
    await expect(
      send({ route: '/auth/login', body: { email: TEST_SIGN_UP.email, ...body } }),
    ).resolves.toMatchObject({ status: 401 });
  });

  it('keeps the only admin of a workspace that has other members', async () => {
    await signInWithMocks();
    const accessToken = readAccessToken();

    const { status, body } = await send({
      route: '/me/deletion',
      accessToken,
      body: { password: DEMO_ACCOUNT.password },
    });

    expect(status).toBe(409);
    expect(body?.type).toContain('last-admin');
    expect(listEmails()).toContain(DEMO_ACCOUNT.email);
  });

  it.each(['/me/deletion', '/me/deletion/google'])(
    'refuses the shared demo account on %s, whatever the proof',
    async (route) => {
      await openDemoTestSession();
      const accessToken = readAccessToken();

      const { status, body } = await send({ route, accessToken, body: {} });

      expect(status).toBe(403);
      expect(body?.type).toContain('demo-account-locked');
      expect(body?.detail).toBe(MOCK_DEMO_LOCKS.deletion);
    },
  );

  it('asks an account with a password for a proof when it gives none', async () => {
    await openSignUpTestSession();
    const accessToken = readAccessToken();

    const { status, body } = await send({ route: '/me/deletion', accessToken, body: {} });

    expect(status).toBe(409);
    expect(body?.type).toContain('google-proof-missing');
  });

  it('accepts the proof from Google once', async () => {
    await openGoogleSignUpTestSession();
    const accessToken = readAccessToken();
    await send({ route: '/me/deletion/google', accessToken });

    await expect(send({ route: '/me/deletion', accessToken, body: {} })).resolves.toMatchObject({
      status: 204,
    });
    expect(mockAuthState.deletionProof).toBeUndefined();
  });

  it('refuses a proof from Google after five minutes, then asks for another', async () => {
    await openGoogleSignUpTestSession();
    const accessToken = readAccessToken();
    await send({ route: '/me/deletion/google', accessToken });
    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + MOCK_DELETION_PROOF_LIFETIME_MS,
    });

    const expired = await send({ route: '/me/deletion', accessToken, body: {} });
    const missing = await send({ route: '/me/deletion', accessToken, body: {} });

    expect(expired.body?.type).toContain('google-proof-expired');
    expect(missing.body?.type).toContain('google-proof-missing');
  });

  it('refuses the proof of another account', async () => {
    await openGoogleSignUpTestSession();
    const accessToken = readAccessToken();
    mockAuthState.deletionProof = { accountId: DEMO_ACCOUNT.id, provenAt: Date.now() };

    const { body } = await send({ route: '/me/deletion', accessToken, body: {} });

    expect(body?.type).toContain('google-proof-missing');
  });
});
