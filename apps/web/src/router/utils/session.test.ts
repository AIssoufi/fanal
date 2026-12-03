import { isRedirect } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { RENEWAL_MARGIN_MS } from '../../api/session/constants';
import { sessionStore } from '../../api/session/store';
import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import { countRefreshRequests, openTestSession, signInOnMocks } from '../../test/session';
import { requireSession } from './session';

/** Status of a server error of the API. */
const SERVICE_UNAVAILABLE_STATUS = 503;

/**
 * Runs the guard and gives back what it threw.
 *
 * @param href Page asked for.
 * @returns The error or redirect thrown, or `undefined` when the page can open.
 */
async function catchGuard(href: string): Promise<unknown> {
  try {
    await requireSession({ href });
    return undefined;
  } catch (error) {
    return error;
  }
}

/** Makes the renewal fail as when the network is lost. */
function loseNetworkOnRenewal(): void {
  server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));
}

/** Makes the renewal fail on a server error. */
function failServerOnRenewal(): void {
  server.use(
    http.post(apiUrl('/auth/refresh'), () =>
      HttpResponse.json({}, { status: SERVICE_UNAVAILABLE_STATUS }),
    ),
  );
}

describe('requireSession', () => {
  it('lets the page open at once with a session that does not expire soon', async () => {
    openTestSession();
    const refreshes = countRefreshRequests();

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(refreshes.count).toBe(0);
  });

  it('lets the page open under the dialog while a session has expired', async () => {
    openTestSession();
    sessionStore.getState().expireSession();
    const refreshes = countRefreshRequests();

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(refreshes.count).toBe(0);
  });

  it('restores the session of the cookie when the tab has none, as after a reload', async () => {
    await signInOnMocks();

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(sessionStore.getState().session?.accessToken).toBe('mock-access-2');
  });

  it('renews a session whose token expires within the margin', async () => {
    await signInOnMocks();
    openTestSession({ expiresInMs: RENEWAL_MARGIN_MS });
    const refreshes = countRefreshRequests();

    await requireSession({ href: '/brouillons' });

    expect(refreshes.count).toBe(1);
    expect(sessionStore.getState().session?.accessToken).toBe('mock-access-2');
  });

  it('does not renew a session whose token expires just after the margin', async () => {
    openTestSession({ expiresInMs: RENEWAL_MARGIN_MS + 1000 });
    const refreshes = countRefreshRequests();

    await requireSession({ href: '/brouillons' });

    expect(refreshes.count).toBe(0);
  });

  it('opens the sign-in page with the page asked for, when nobody is signed in', async () => {
    const thrown = await catchGuard('/calendrier?vue=semaine');

    expect(isRedirect(thrown)).toBe(true);
    expect(thrown).toMatchObject({
      options: { to: '/connexion', search: { retour: '/calendrier?vue=semaine' }, replace: true },
    });
  });

  it('opens the sign-in page without a return for the dashboard', async () => {
    const thrown = await catchGuard('/');

    expect(thrown).toMatchObject({ options: { to: '/connexion', search: {} } });
  });

  it('drops a page asked for that would leave the app', async () => {
    const thrown = await catchGuard('//evil.example');

    expect(thrown).toMatchObject({ options: { to: '/connexion', search: {} } });
  });

  it('lets the page open under the dialog when the session of a user at work is refused', async () => {
    openTestSession({ expiresInMs: 0 });

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('keeps a session and lets the page open when the network is lost', async () => {
    openTestSession({ accessToken: 'still-valid', expiresInMs: 0 });
    loseNetworkOnRenewal();

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(sessionStore.getState().session?.accessToken).toBe('still-valid');
  });

  it('keeps a session and lets the page open when the API fails', async () => {
    openTestSession({ accessToken: 'still-valid', expiresInMs: 0 });
    failServerOnRenewal();

    await expect(requireSession({ href: '/brouillons' })).resolves.toBeUndefined();

    expect(sessionStore.getState().session?.accessToken).toBe('still-valid');
  });

  it('gives up without a session when the network is lost', async () => {
    loseNetworkOnRenewal();

    await expect(requireSession({ href: '/brouillons' })).rejects.toBeInstanceOf(TypeError);
  });

  it('gives up without a session when the API fails', async () => {
    failServerOnRenewal();

    const thrown = await catchGuard('/brouillons');

    expect(thrown).toBeInstanceOf(ApiError);
    expect(thrown).toMatchObject({ status: SERVICE_UNAVAILABLE_STATUS });
  });
});
