import { act, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { sessionStore } from '../../../../../api/session/store';
import type { ExpiredSession } from '../../../../../api/session/types';
import { DEMO_ACCOUNT } from '../../../../../mocks/auth/constants';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { renderWithRouter } from '../../../../../test/router';
import { buildSessionResponse } from '../../../../../test/session';
import { useGoogleReconnect, type UseGoogleReconnectParams } from './useGoogleReconnect';

/** User and workspace of the demo account, here without a password, as if created with Google. */
const { user, workspace } = buildSessionResponse();

/**
 * Builds a session that expired, of the demo account without a password.
 *
 * @param remember Whether the user chose to stay signed in.
 * @returns A new expired session, another object at each call.
 */
function expiredSessionOf(remember = false): ExpiredSession {
  return { user: { ...user, has_password: false }, workspace, remember };
}

/** Problem of an API without the sign-in with Google. */
const UNAVAILABLE = {
  type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable',
  title: 'Sign-in with Google unavailable',
  status: 503,
};

/**
 * The hook on the expired session of the store, with a field before the button, so that the
 * focus has somewhere else to be, and the reason of a failure in an output.
 */
function Reconnect() {
  const expiredSession = useStore(sessionStore, (state) => state.expiredSession);
  const { start, isStarting, error, buttonRef } = useGoogleReconnect({ expiredSession });
  return (
    <>
      <input aria-label="Compte" />
      <button
        ref={buttonRef}
        type="button"
        aria-busy={isStarting}
        onClick={() => {
          start();
        }}
      >
        Continuer avec Google
      </button>
      <output>{error ?? ''}</output>
    </>
  );
}

/** Props of {@link SubmitReconnect}. */
interface SubmitReconnectProps {
  /** Parameters of the hook; none at all when missing. */
  params?: UseGoogleReconnectParams;
  /** Called when the start cancels the submit event it is given. */
  onPreventDefault?: () => void;
}

/**
 * The hook on given parameters, started as the form of the dialog does, with a submit event, or
 * without any event.
 */
function SubmitReconnect({ params, onPreventDefault = () => undefined }: SubmitReconnectProps) {
  const { start } = useGoogleReconnect(params);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          start({ preventDefault: onPreventDefault });
        }}
      >
        Envoyer
      </button>
      <button
        type="button"
        onClick={() => {
          start();
        }}
      >
        Démarrer
      </button>
    </>
  );
}

/**
 * Renders the hook on a page of the app, with the expired session of the store.
 *
 * @param path Page on screen when the session expired.
 * @returns The render result, with the router.
 */
async function renderReconnect(path = '/brouillons') {
  return renderWithRouter({ ui: <Reconnect />, path });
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

/** Makes the API answer that the sign-in with Google is off. */
function answerUnavailable() {
  server.use(
    http.post(apiUrl('/auth/google'), () =>
      HttpResponse.json(UNAVAILABLE, {
        status: 503,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    ),
  );
}

/**
 * Returns « Continuer avec Google ».
 *
 * @returns The button.
 */
function googleButton() {
  return screen.getByRole('button', { name: 'Continuer avec Google' });
}

describe('useGoogleReconnect', () => {
  it('signs the account in again with its address, its choice and the page on screen', async () => {
    const bodies = recordStarts();
    sessionStore.setState({ expiredSession: expiredSessionOf(true) });
    const { router } = await renderReconnect('/calendrier?vue=semaine#mardi');

    await userEvent.click(googleButton());

    await waitFor(() => {
      expect(bodies).toEqual([
        {
          remember: true,
          return_path: '/calendrier?vue=semaine#mardi',
          email: DEMO_ACCOUNT.email,
        },
      ]);
    });
    // The mocks sign the same account in and answer the page, which opens without the dialog.
    await waitFor(() => {
      expect(sessionStore.getState().expiredSession).toBeNull();
    });
    expect(router.state.location.pathname).toBe('/calendrier');
  });

  it('gives the focus to the button each time a session expires', async () => {
    await renderReconnect();
    expect(googleButton()).not.toHaveFocus();

    act(() => {
      sessionStore.setState({ expiredSession: expiredSessionOf() });
    });

    expect(googleButton()).toHaveFocus();
    act(() => {
      screen.getByRole('textbox', { name: 'Compte' }).focus();
      sessionStore.setState({ expiredSession: expiredSessionOf() });
    });
    expect(googleButton()).toHaveFocus();
  });

  it('cancels the submit event of the form', async () => {
    const bodies = recordStarts();
    const onPreventDefault = vi.fn();
    const params = { expiredSession: expiredSessionOf() };
    await renderWithRouter({
      ui: <SubmitReconnect params={params} onPreventDefault={onPreventDefault} />,
      path: '/brouillons',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }));

    expect(onPreventDefault).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
  });

  it.each([undefined, null])('starts nothing without an expired session (%j)', async (session) => {
    const bodies = recordStarts();
    const onPreventDefault = vi.fn();
    await renderWithRouter({
      ui: (
        <SubmitReconnect params={{ expiredSession: session }} onPreventDefault={onPreventDefault} />
      ),
      path: '/brouillons',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Démarrer' }));

    expect(onPreventDefault).toHaveBeenCalledTimes(1);
    expect(bodies).toEqual([]);
  });

  it('starts nothing when called without parameters', async () => {
    const bodies = recordStarts();
    await renderWithRouter({ ui: <SubmitReconnect />, path: '/brouillons' });

    await userEvent.click(screen.getByRole('button', { name: 'Démarrer' }));

    expect(bodies).toEqual([]);
  });

  it('tells why a start failed, until another session expires', async () => {
    answerUnavailable();
    sessionStore.setState({ expiredSession: expiredSessionOf() });
    await renderReconnect();

    await userEvent.click(googleButton());

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('indisponible');
    });
    expect(googleButton()).toHaveAttribute('aria-busy', 'false');
    act(() => {
      sessionStore.setState({ expiredSession: expiredSessionOf() });
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('hides the failure once the dialog closes', async () => {
    answerUnavailable();
    sessionStore.setState({ expiredSession: expiredSessionOf() });
    await renderReconnect();
    await userEvent.click(googleButton());
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('indisponible');
    });

    act(() => {
      sessionStore.getState().closeSession();
    });

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
