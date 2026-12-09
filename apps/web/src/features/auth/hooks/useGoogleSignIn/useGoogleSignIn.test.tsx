import { act, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MEMBERS_QUERY_KEY } from '../../../../api/constants';
import { sessionStore } from '../../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { mockAuthState } from '../../../../mocks/auth/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import * as navigation from '../../../../utils/navigation';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import { type StartGoogleSignInParams, useGoogleSignIn } from './useGoogleSignIn';

vi.mock('../../../../utils/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof navigation>();
  return { ...actual, followAuthorization: vi.fn(actual.followAuthorization) };
});

/** Page of Google, as the API answers it. */
const GOOGLE_PAGE = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=fanal&state=abc';

/** Props of {@link GoogleButton}. */
interface GoogleButtonProps {
  /** What the button starts the sign-in with. */
  params?: StartGoogleSignInParams;
}

/**
 * « Continuer avec Google » with the hook: it waits while the sign-in starts, tells why it
 * failed, and « Deux fois » starts twice in the same click.
 */
function GoogleButton({ params }: GoogleButtonProps) {
  const { start, isStarting, error } = useGoogleSignIn();
  return (
    <>
      <button
        type="button"
        aria-busy={isStarting}
        onClick={() => {
          void start(params);
        }}
      >
        Continuer avec Google
      </button>
      <button
        type="button"
        onClick={() => {
          void start(params);
          void start(params);
        }}
      >
        Deux fois
      </button>
      <output>{error ?? ''}</output>
    </>
  );
}

/**
 * Renders the button on the sign-in page, with a tab that holds the session, the reads and a
 * draft of another account.
 *
 * @param params What the button starts the sign-in with.
 * @returns The render result with the router, and the client of the data layer.
 */
async function renderButton(params?: StartGoogleSignInParams) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(MEMBERS_QUERY_KEY, { items: [] });
  composeDraftStore.getState().startDraft({ ownerId: DEMO_ACCOUNT.id });
  const view = await renderWithRouter({
    ui: <GoogleButton params={params} />,
    path: '/connexion',
    queryClient,
  });
  return { ...view, queryClient };
}

/**
 * Records the bodies sent to `POST /auth/google`, which the mocks then answer, unless the test
 * answers first.
 *
 * @returns The bodies, in their order.
 */
function recordStarts() {
  const bodies: unknown[] = [];
  server.use(
    http.post(apiUrl('/auth/google'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
  );
  return bodies;
}

/**
 * Tells whether the button says that the sign-in is starting.
 *
 * @returns The value of its `aria-busy`.
 */
function isBusy() {
  return screen.getByRole('button', { name: 'Continuer avec Google' }).getAttribute('aria-busy');
}

/**
 * Sends a `pageshow` event, as the browser does when the page shows again.
 *
 * @param persisted Whether the page comes back from the cache of the browser.
 */
function showPage(persisted: boolean) {
  const event = new Event('pageshow');
  Object.defineProperty(event, 'persisted', { value: persisted });
  act(() => {
    window.dispatchEvent(event);
  });
}

beforeEach(() => {
  vi.mocked(navigation.followAuthorization).mockClear();
});

afterEach(() => {
  composeDraftStore.getState().clearDraft();
});

describe('useGoogleSignIn', () => {
  it('opens the page that the mocks answer, signed in, after forgetting the other account', async () => {
    const bodies = recordStarts();
    const { router, queryClient } = await renderButton({
      remember: true,
      returnPath: '/calendrier?vue=semaine',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/calendrier');
    });
    expect(router.state.location.search).toEqual({ vue: 'semaine' });
    expect(bodies).toEqual([{ remember: true, return_path: '/calendrier?vue=semaine' }]);
    expect(sessionStore.getState().session).toBeNull();
    expect(mockAuthState.cookie).toBe('mock-refresh-1');
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
    expect(composeDraftStore.getState().draft).toBeNull();
    expect(isBusy()).toBe('false');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('signs the same account in again and keeps the draft of the tab', async () => {
    const bodies = recordStarts();
    const { router, queryClient } = await renderButton({
      remember: false,
      returnPath: '/publier',
      email: DEMO_ACCOUNT.email,
    });
    const draft = composeDraftStore.getState().draft;

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/publier');
    });
    expect(bodies).toEqual([
      { remember: false, return_path: '/publier', email: DEMO_ACCOUNT.email },
    ]);
    expect(sessionStore.getState().session).toBeNull();
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
    expect(draft).not.toBeNull();
    expect(composeDraftStore.getState().draft).toBe(draft);
  });

  it('starts without staying signed in and toward the dashboard by default', async () => {
    const bodies = recordStarts();
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(bodies).toEqual([{ remember: false }]);
  });

  it('leaves for the page of Google and stays busy until the page unloads', async () => {
    const leave = vi.fn();
    const { followAuthorization } = await vi.importActual<typeof navigation>(
      '../../../../utils/navigation',
    );
    vi.mocked(navigation.followAuthorization).mockImplementationOnce((params) => {
      followAuthorization({ ...params, leave });
    });
    server.use(
      http.post(apiUrl('/auth/google'), () => HttpResponse.json({ authorize_url: GOOGLE_PAGE })),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(leave).toHaveBeenCalledExactlyOnceWith(GOOGLE_PAGE);
    });
    expect(isBusy()).toBe('true');
    expect(router.state.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('starts again when the browser shows the page from its cache, after the back button', async () => {
    vi.mocked(navigation.followAuthorization).mockImplementationOnce(() => undefined);
    await renderButton();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    await waitFor(() => {
      expect(isBusy()).toBe('true');
    });

    showPage(false);
    expect(isBusy()).toBe('true');

    showPage(true);
    expect(isBusy()).toBe('false');
  });

  it('sends one start for two calls of the same click', async () => {
    const bodies = recordStarts();
    await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Deux fois' }));

    await waitFor(() => {
      expect(isBusy()).toBe('false');
    });
    expect(bodies).toHaveLength(1);
  });

  it.each([
    [
      'indisponible',
      'an API without the sign-in with Google',
      () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable',
            title: 'Sign-in with Google unavailable',
            status: 503,
          },
          { status: 503, headers: { 'Content-Type': 'application/problem+json' } },
        ),
    ],
    ['unreachable', 'a lost network', () => HttpResponse.error()],
    ['unreachable', 'a failure of the API', () => new HttpResponse(null, { status: 500 })],
    ['erreur', 'a refused body', () => new HttpResponse(null, { status: 422 })],
  ])('tells %s for %s, then lets the user try again', async (error, _case, answer) => {
    server.use(http.post(apiUrl('/auth/google'), answer, { once: true }));
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(error);
    });
    expect(isBusy()).toBe('false');
    expect(router.state.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().session).not.toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('stops listening to the page once unmounted', async () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = await renderButton();

    unmount();

    expect(removeListener).toHaveBeenCalledWith('pageshow', expect.any(Function));
    removeListener.mockRestore();
  });
});
