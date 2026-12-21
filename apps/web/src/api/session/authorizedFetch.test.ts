import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { DEMO_VISITOR, MOCK_ACCESS_TOKEN_PREFIX } from '../../mocks/auth/constants';
import { mockAuthState } from '../../mocks/auth/state';
import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import {
  buildSessionResponse,
  countRefreshRequests,
  openDemoTestSession,
  openTestSession,
  signInOnMocks,
} from '../../test/session';
import { API_BASE_URL } from '../baseUrl';
import { PROBLEM_TYPE_BASE } from '../constants';
import { apiClient } from '../client';
import type { SessionResponse } from '../types';
import { authorizedFetch } from './authorizedFetch';
import { sessionStore } from './store';

/** Address of a protected route of the tests, which the API does not serve yet. */
const POSTS_URL = `${API_BASE_URL}/posts`;

/** What a protected route of the tests received. */
interface ReceivedRequest {
  /** Value of the `Authorization` header, or `null`. */
  authorization: string | null;
  /** Text of the body. */
  body: string;
}

/**
 * Serves a protected route that accepts only the access tokens of the mocks, as the API accepts
 * only the tokens it signed, and records what each request carried.
 *
 * @returns What the route received, in order.
 */
function serveProtectedPosts(): ReceivedRequest[] {
  const received: ReceivedRequest[] = [];
  server.use(
    http.post(POSTS_URL, async ({ request }) => {
      const authorization = request.headers.get('Authorization');
      received.push({ authorization, body: await request.text() });
      const isAccepted = authorization?.startsWith(`Bearer ${MOCK_ACCESS_TOKEN_PREFIX}`) ?? false;
      return isAccepted
        ? HttpResponse.json({ id: 'post-1' }, { status: 201 })
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
  );
  return received;
}

/**
 * Builds a request to the protected route of the tests, with a body.
 *
 * @returns A new request.
 */
function postRequest(): Request {
  return new Request(POSTS_URL, { method: 'POST', body: '{"title":"Atelier"}' });
}

describe('authorizedFetch', () => {
  it('sends the access token of the session', async () => {
    const received = serveProtectedPosts();
    openTestSession({ accessToken: 'mock-access-9' });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(received).toEqual([
      { authorization: 'Bearer mock-access-9', body: '{"title":"Atelier"}' },
    ]);
  });

  it('sends a request without token when nobody is signed in, and renews nothing', async () => {
    const refreshes = countRefreshRequests();
    let authorization: string | null = 'not read';
    server.use(
      http.get(apiUrl('/health'), ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    const response = await authorizedFetch(new Request(`${API_BASE_URL}/health`));

    expect(response.ok).toBe(true);
    expect(authorization).toBeNull();
    expect(refreshes.count).toBe(0);
  });

  it('renews first a token that expires within a minute', async () => {
    await signInOnMocks();
    const received = serveProtectedPosts();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: 'mock-access-old', expiresInMs: 30_000 });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(refreshes.count).toBe(1);
    expect(received.map((request) => request.authorization)).toEqual(['Bearer mock-access-2']);
  });

  it('renews after a 401 and sends the request again, body included', async () => {
    await signInOnMocks();
    const received = serveProtectedPosts();
    openTestSession({ accessToken: 'signed-by-an-old-key' });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(received).toEqual([
      { authorization: 'Bearer signed-by-an-old-key', body: '{"title":"Atelier"}' },
      { authorization: 'Bearer mock-access-2', body: '{"title":"Atelier"}' },
    ]);
    expect(sessionStore.getState().session?.accessToken).toBe('mock-access-2');
  });

  it('restores the session from the cookie after a reload', async () => {
    await signInOnMocks();
    const received = serveProtectedPosts();

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(received.map((request) => request.authorization)).toEqual([
      null,
      'Bearer mock-access-2',
    ]);
    expect(sessionStore.getState().session?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('gives back the 401 and expires the session when the renewal is refused', async () => {
    const received = serveProtectedPosts();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: 'expired-elsewhere' });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(received).toHaveLength(1);
    expect(refreshes.count).toBe(1);
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('renews once at most for a request', async () => {
    await signInOnMocks();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: 'about-to-expire', expiresInMs: 1000 });
    server.use(http.post(POSTS_URL, () => HttpResponse.json({ status: 401 }, { status: 401 })));

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(refreshes.count).toBe(1);
  });

  it('sends again with the session that another request renewed meanwhile', async () => {
    const refreshes = countRefreshRequests();
    const received = serveProtectedPosts();
    openTestSession({ accessToken: 'stale' });
    server.use(
      http.post(POSTS_URL, ({ request }) => {
        if (request.headers.get('Authorization') !== 'Bearer stale') {
          return undefined;
        }
        sessionStore.getState().openSession({
          response: buildSessionResponse({ access_token: 'mock-access-7' }),
        });
        return HttpResponse.json({ status: 401 }, { status: 401 });
      }),
    );

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(refreshes.count).toBe(0);
    expect(received.map((request) => request.authorization)).toEqual(['Bearer mock-access-7']);
  });

  it('shares one renewal between the requests refused together', async () => {
    await signInOnMocks();
    serveProtectedPosts();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: 'stale' });

    const responses = await Promise.all([
      authorizedFetch(postRequest()),
      authorizedFetch(postRequest()),
      authorizedFetch(postRequest()),
    ]);

    expect(responses.map((response) => response.status)).toEqual([201, 201, 201]);
    expect(refreshes.count).toBe(1);
  });

  it('fails when the renewal cannot reach the API', async () => {
    serveProtectedPosts();
    openTestSession({ accessToken: 'stale' });
    server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));

    await expect(authorizedFetch(postRequest())).rejects.toBeInstanceOf(TypeError);
  });

  it('serves every call of the API client', async () => {
    openTestSession({ accessToken: 'mock-access-4' });
    let authorization: string | null = null;
    server.use(
      http.get(apiUrl('/health'), ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    await apiClient.GET('/health');

    expect(authorization).toBe('Bearer mock-access-4');
  });
});

/** Access token that the API refuses, in the tests of a change of account. */
const STALE_TOKEN = 'stale';

/** Workspace of the tests other than Maison Lumen, where the demo account also works. */
const OTHER_WORKSPACE_ID = '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b';

/**
 * Serves the protected route of the tests as the API would after a change of session in the tab:
 * the request with {@link STALE_TOKEN} opens the session `response` describes while it is on its
 * way, as a renewal or a sign-in would, then gets a 401; any other token gets a 201.
 *
 * @param response Session that opens in the tab while the first request is refused.
 * @returns The `Authorization` header of each request that reached the route, in order.
 */
function refuseWhileSessionChanges(response: SessionResponse): (string | null)[] {
  const authorizations: (string | null)[] = [];
  server.use(
    http.post(POSTS_URL, ({ request }) => {
      const authorization = request.headers.get('Authorization');
      authorizations.push(authorization);
      const isStale = authorization === `Bearer ${STALE_TOKEN}`;
      if (!isStale) {
        return HttpResponse.json({ id: 'post-1' }, { status: 201 });
      }
      sessionStore.getState().openSession({ response });
      return HttpResponse.json({ status: 401 }, { status: 401 });
    }),
  );
  return authorizations;
}

describe('authorizedFetch, account changed while a request was refused', () => {
  it('sends the request once again with the renewed token of the same account', async () => {
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: STALE_TOKEN });
    const authorizations = refuseWhileSessionChanges(
      buildSessionResponse({ access_token: 'mock-access-8' }),
    );

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(authorizations).toEqual([`Bearer ${STALE_TOKEN}`, 'Bearer mock-access-8']);
    expect(refreshes.count).toBe(0);
  });

  it('gives back the 401 when another user signed in, and sends nothing with their session', async () => {
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: STALE_TOKEN });
    const camille = buildSessionResponse();
    const authorizations = refuseWhileSessionChanges(
      buildSessionResponse({
        access_token: 'mock-access-visitor',
        user: { ...camille.user, id: DEMO_VISITOR.id, email: DEMO_VISITOR.email },
      }),
    );

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(authorizations).toEqual([`Bearer ${STALE_TOKEN}`]);
    expect(refreshes.count).toBe(0);
    expect(sessionStore.getState().session?.user.id).toBe(DEMO_VISITOR.id);
  });

  it('gives back the 401 when the same user opened another workspace', async () => {
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: STALE_TOKEN });
    const camille = buildSessionResponse();
    const authorizations = refuseWhileSessionChanges(
      buildSessionResponse({
        access_token: 'mock-access-elsewhere',
        workspace: { ...camille.workspace, id: OTHER_WORKSPACE_ID },
      }),
    );

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(authorizations).toEqual([`Bearer ${STALE_TOKEN}`]);
    expect(refreshes.count).toBe(0);
  });

  it('gives back the 401 when the renewal answers the account of another tab', async () => {
    await openDemoTestSession();
    const received = serveProtectedPosts();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: STALE_TOKEN });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(received.map((request) => request.authorization)).toEqual([`Bearer ${STALE_TOKEN}`]);
    expect(refreshes.count).toBe(1);
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });
});

/**
 * Serves the protected route of the tests with a 403 of the API, counting the requests.
 *
 * @param code Problem code of the refusal.
 * @returns The counter of the requests that reached the route.
 */
function refusePosts(code: string): { count: number } {
  const received = { count: 0 };
  server.use(
    http.post(POSTS_URL, () => {
      received.count += 1;
      return HttpResponse.json(
        { type: `${PROBLEM_TYPE_BASE}${code}`, status: 403, title: 'Forbidden' },
        { status: 403, headers: { 'Content-Type': 'application/problem+json' } },
      );
    }),
  );
  return received;
}

/**
 * Gives the demo account of the mocks a new role, as an admin would.
 *
 * @param role Role that the next renewal of the session answers.
 */
function changeDemoRole(role: 'admin' | 'editor' | 'viewer'): void {
  const [account] = mockAuthState.accounts;
  if (account) {
    account.workspace = { ...account.workspace, role };
  }
}

describe('authorizedFetch, roles changed by an admin', () => {
  it('renews the session after a 403 role-not-allowed, which comes back to the caller', async () => {
    await signInOnMocks();
    openTestSession();
    changeDemoRole('viewer');
    const received = refusePosts('role-not-allowed');
    const refreshes = countRefreshRequests();

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ status: 403 });
    expect(received.count).toBe(1);
    expect(refreshes.count).toBe(1);
    expect(sessionStore.getState().session?.workspace.role).toBe('viewer');
  });

  it.each(['invalid-upload-url', 'role-not-allowed-elsewhere'])(
    'renews nothing after another 403, %s',
    async (code) => {
      openTestSession();
      refusePosts(code);
      const refreshes = countRefreshRequests();

      const response = await authorizedFetch(postRequest());

      expect(response.status).toBe(403);
      expect(refreshes.count).toBe(0);
    },
  );

  it('renews once at most when the token was renewed just before', async () => {
    await signInOnMocks();
    openTestSession({ accessToken: 'about-to-expire', expiresInMs: 1000 });
    refusePosts('role-not-allowed');
    const refreshes = countRefreshRequests();

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(403);
    expect(refreshes.count).toBe(1);
  });

  it('gives back the 403 when the renewal cannot reach the API', async () => {
    openTestSession();
    refusePosts('role-not-allowed');
    server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(403);
    expect(sessionStore.getState().session?.workspace.role).toBe('admin');
  });

  it('expires the session when the API refuses its renewal', async () => {
    openTestSession();
    refusePosts('role-not-allowed');

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(403);
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });
});

describe('authorizedFetch, cookie of another account signed in from another tab', () => {
  it('sends without the token of the other account a request renewed before it leaves', async () => {
    await openDemoTestSession();
    const received = serveProtectedPosts();
    const refreshes = countRefreshRequests();
    openTestSession({ accessToken: 'about-to-expire', expiresInMs: 30_000 });

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(401);
    expect(refreshes.count).toBe(1);
    expect(received.map((request) => request.authorization)).toEqual([null]);
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('expires the session after a 403 role-not-allowed in place of taking the other account', async () => {
    await openDemoTestSession();
    openTestSession();
    const received = refusePosts('role-not-allowed');

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(403);
    expect(received.count).toBe(1);
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('restores the session of the cookie, whatever its account, in a tab without any', async () => {
    await openDemoTestSession();
    sessionStore.getState().closeSession();
    const received = serveProtectedPosts();

    const response = await authorizedFetch(postRequest());

    expect(response.status).toBe(201);
    expect(received).toHaveLength(2);
    expect(sessionStore.getState().session?.user.email).toBe(DEMO_VISITOR.email);
  });
});
