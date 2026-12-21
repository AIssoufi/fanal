import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import {
  buildSessionResponse,
  countRefreshRequests,
  openDemoTestSession,
  openTestSession,
  signInOnMocks,
} from '../../test/session';
import { ApiError } from '../ApiError';
import { RENEWAL_LOCK_NAME } from './constants';
import { renewSession } from './renewal';
import { sessionStore } from './store';

/** Workspace of another account than the ones of the mocks, for the same user. */
const OTHER_WORKSPACE_ID = '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b';

/**
 * Makes the renewal of the mocks answer a session of the demo account, changed as given.
 *
 * @param overrides Members of the session that the renewal answers.
 */
function renewWith(overrides: Parameters<typeof buildSessionResponse>[0]): void {
  server.use(
    http.post(apiUrl('/auth/refresh'), () =>
      HttpResponse.json(buildSessionResponse({ access_token: 'renewed', ...overrides })),
    ),
  );
}

describe('renewSession', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
  });

  it('renews the session of the cookie and keeps it', async () => {
    await signInOnMocks();

    const session = await renewSession();

    expect(session?.accessToken).toBe('mock-access-2');
    expect(session?.user.name).toBe('Camille Roux');
    expect(sessionStore.getState().session).toBe(session);
  });

  it('sends one renewal for the calls that come together', async () => {
    await signInOnMocks();
    const refreshes = countRefreshRequests();

    const sessions = await Promise.all([renewSession(), renewSession(), renewSession()]);

    expect(refreshes.count).toBe(1);
    expect(new Set(sessions).size).toBe(1);
    expect(sessions[0]?.accessToken).toBe('mock-access-2');
  });

  it('sends a new renewal once the one before has settled', async () => {
    await signInOnMocks();
    const refreshes = countRefreshRequests();

    await renewSession();
    const session = await renewSession();

    expect(refreshes.count).toBe(2);
    expect(session?.accessToken).toBe('mock-access-3');
  });

  it('renews under the lock that the tabs share', async () => {
    await signInOnMocks();
    const names: string[] = [];
    const locks = {
      request: (name: string, task: () => Promise<unknown>) => {
        names.push(name);
        return task();
      },
    };
    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });

    await renewSession();

    expect(names).toEqual([RENEWAL_LOCK_NAME]);
  });

  it('waits for the renewal of another tab before sending its own', async () => {
    await signInOnMocks();
    const refreshes = countRefreshRequests();
    let releaseOtherTab: () => void = () => undefined;
    const otherTabDone = new Promise<void>((resolve) => {
      releaseOtherTab = resolve;
    });
    let queue: Promise<unknown> = otherTabDone;
    const locks = {
      request: vi.fn((_name: string, task: () => Promise<unknown>) => {
        const run = queue.then(task);
        queue = run;
        return run;
      }),
    };
    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });

    const renewal = renewSession();
    await Promise.resolve();
    expect(refreshes.count).toBe(0);
    releaseOtherTab();

    await expect(renewal).resolves.toMatchObject({ accessToken: 'mock-access-2' });
    expect(refreshes.count).toBe(1);
  });

  it('expires the open session when the API refuses to renew it', async () => {
    openTestSession();

    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('expires nothing when the API refuses to restore a session', async () => {
    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().expiredSession).toBeNull();
  });

  it('keeps the session when the network is lost', async () => {
    openTestSession({ accessToken: 'still-valid' });
    server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));

    await expect(renewSession()).rejects.toBeInstanceOf(TypeError);

    expect(sessionStore.getState().session?.accessToken).toBe('still-valid');
  });

  it('keeps the session when the API fails', async () => {
    openTestSession({ accessToken: 'still-valid' });
    server.use(
      http.post(apiUrl('/auth/refresh'), () =>
        HttpResponse.json({ title: 'Service Unavailable', status: 503 }, { status: 503 }),
      ),
    );

    const error: unknown = await renewSession().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503 });
    expect(sessionStore.getState().session?.accessToken).toBe('still-valid');
  });
});

describe('renewSession, account of the cookie changed by another tab', () => {
  it('expires the session of the tab in place of opening the account of the cookie', async () => {
    await openDemoTestSession();
    openTestSession();

    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('expires the session when the API renews the same user in another workspace', async () => {
    openTestSession();
    const { workspace } = buildSessionResponse();
    renewWith({ workspace: { ...workspace, id: OTHER_WORKSPACE_ID } });

    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.workspace.id).toBe(workspace.id);
  });

  it('keeps the expired session when the account of the cookie is another one', async () => {
    await openDemoTestSession();
    openTestSession();
    sessionStore.getState().expireSession();

    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('opens the session again when the expired one belongs to the account of the cookie', async () => {
    await signInOnMocks();
    openTestSession();
    sessionStore.getState().expireSession();

    const session = await renewSession();

    expect(session?.user.email).toBe('camille@maisonlumen.fr');
    expect(sessionStore.getState().expiredSession).toBeNull();
  });

  it('keeps the new role that an admin gave to the same account', async () => {
    openTestSession();
    const { workspace } = buildSessionResponse();
    renewWith({ workspace: { ...workspace, role: 'viewer' } });

    const session = await renewSession();

    expect(session?.accessToken).toBe('renewed');
    expect(session?.workspace.role).toBe('viewer');
  });

  it('opens the session of the cookie, whatever its account, in a tab without any', async () => {
    await openDemoTestSession();
    sessionStore.getState().closeSession();

    const session = await renewSession();

    expect(session?.user.is_demo).toBe(true);
    expect(sessionStore.getState().session).toBe(session);
  });

  it.each([
    ['no user', { user: null }],
    ['no workspace', { workspace: null }],
    ['an empty user id', { user: { ...buildSessionResponse().user, id: '' } }],
  ])('expires the session when the API answers a session with %s', async (_label, overrides) => {
    openTestSession();
    server.use(
      http.post(apiUrl('/auth/refresh'), () =>
        HttpResponse.json({ ...buildSessionResponse({ access_token: 'renewed' }), ...overrides }),
      ),
    );

    await expect(renewSession()).resolves.toBeNull();

    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });
});
