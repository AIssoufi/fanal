import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { mockAuthState } from '../mocks/auth/state';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import {
  openDemoTestSession,
  openGoogleSignUpTestSession,
  openSignUpTestSession,
  signInWithMocks,
  TEST_SIGN_UP,
} from '../test/session';
import {
  deleteAccount,
  deletionPreviewQueryOptions,
  readDeletionPreview,
  startGoogleDeletionProof,
} from './deletion';

/**
 * Watches the requests as they leave the app: MSW rebuilds the ones it receives in Node and drops
 * their credentials.
 *
 * @returns A reader of the credentials of the last request.
 */
function watchCredentials(): () => RequestCredentials | undefined {
  const sendRequest = vi.spyOn(globalThis, 'fetch');
  return () => {
    const sent: unknown = sendRequest.mock.lastCall?.[0];
    return sent instanceof Request ? sent.credentials : undefined;
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('readDeletionPreview', () => {
  it('reads the workspace of the user and its other members', async () => {
    await signInWithMocks();

    await expect(readDeletionPreview()).resolves.toEqual({
      workspace_name: 'Maison Lumen',
      other_members: 1,
      is_only_admin: true,
    });
  });

  it('throws the server error of the API', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/me/deletion'), () => new HttpResponse(null, { status: 503 })));

    await expect(readDeletionPreview()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/me/deletion'), () => HttpResponse.error()));

    await expect(readDeletionPreview()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('deletionPreviewQueryOptions', () => {
  it('names the preview in the cache, and reads it', async () => {
    await openSignUpTestSession();
    const options = deletionPreviewQueryOptions();

    expect(options.queryKey).toEqual(['deletion-preview']);
    await expect(options.queryFn?.({} as never)).resolves.toMatchObject({ other_members: 0 });
  });
});

describe('startGoogleDeletionProof', () => {
  it('answers the page where the browser goes, and deletes nothing', async () => {
    await openGoogleSignUpTestSession();
    const accounts = mockAuthState.accounts.length;

    await expect(startGoogleDeletionProof()).resolves.toEqual({
      authorize_url: '/profil?suppression=confirme',
    });
    expect(mockAuthState.accounts).toHaveLength(accounts);
  });

  it('sends the cookies of the API, where the proof is kept', async () => {
    await openGoogleSignUpTestSession();
    const readCredentials = watchCredentials();

    await startGoogleDeletionProof();

    expect(readCredentials()).toBe('include');
  });

  it('throws the refusal of the shared demo account', async () => {
    await openDemoTestSession();

    await expect(startGoogleDeletionProof()).rejects.toMatchObject({ status: 403 });
  });
});

describe('deleteAccount', () => {
  it('deletes the account with its password, cookies included', async () => {
    await openSignUpTestSession();
    const readCredentials = watchCredentials();

    await expect(deleteAccount({ password: TEST_SIGN_UP.password })).resolves.toBeUndefined();

    expect(readCredentials()).toBe('include');
    expect(mockAuthState.accounts.map(({ email }) => email)).not.toContain(TEST_SIGN_UP.email);
  });

  it('deletes the account with the proof from Google', async () => {
    await openGoogleSignUpTestSession();
    await startGoogleDeletionProof();

    await expect(deleteAccount({ password: null })).resolves.toBeUndefined();
  });

  it('throws the refusal of a wrong password, and deletes nothing', async () => {
    await signInWithMocks();

    await expect(deleteAccount({ password: 'Faux-mot-2026' })).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'password', code: 'wrong_password' }] },
    });
    expect(mockAuthState.accounts.map(({ email }) => email)).toContain(DEMO_ACCOUNT.email);
  });

  it('throws a TypeError when no answer comes back', async () => {
    await signInWithMocks();
    server.use(http.post(apiUrl('/me/deletion'), () => HttpResponse.error()));

    await expect(deleteAccount({ password: DEMO_ACCOUNT.password })).rejects.toBeInstanceOf(
      TypeError,
    );
  });
});
