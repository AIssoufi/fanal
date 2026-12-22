import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { PAGES } from '../../../router/constants';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { buildSessionResponse, openTestSession } from '../../../test/session';
import { composeDraftStore } from '../../compose/store/composeDraftStore';
import { GOOGLE_ERROR_CALLOUTS } from '../constants/google';

/** Bodies that reached `POST /auth/login`, in order. */
type SentBodies = unknown[];

/**
 * Records the bodies sent to the sign-in, which the mocks of the API still answer.
 *
 * @returns The bodies, filled as the requests leave.
 */
function recordLoginBodies(): SentBodies {
  const bodies: SentBodies = [];
  server.use(
    http.post(apiUrl('/auth/login'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
  );
  return bodies;
}

/**
 * Opens the drafts with a session whose renewal the API refuses, as after a long inactivity: the
 * page opens under the dialog.
 *
 * @returns The user of the test, the dialog and the history of the app.
 */
async function openExpiredDrafts() {
  const user = userEvent.setup();
  openTestSession({ expiresInMs: 0 });
  const view = await renderApp({ path: '/brouillons' });
  const dialog = screen.getByRole('alertdialog', { name: 'Votre session a expiré' });
  return { user, dialog, ...view };
}

describe('SessionExpiredDialog', () => {
  it('opens over the page when the session is refused, with the texts of the mockup', async () => {
    const { dialog, history } = await openExpiredDrafts();

    expect(dialog).toHaveAccessibleDescription(
      'Par sécurité, Fanal vous déconnecte après une longue inactivité. Saisissez votre mot de ' +
        'passe pour reprendre là où vous en étiez\u00a0: le texte en cours est conservé.',
    );
    expect(within(dialog).getByLabelText('Compte')).toHaveValue('camille@maisonlumen.fr');
    expect(within(dialog).getByLabelText('Compte')).toHaveAttribute('readonly');
    expect(within(dialog).getByLabelText('Mot de passe')).toHaveAttribute('type', 'password');
    expect(within(dialog).getByRole('link', { name: 'Changer de compte' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    const reconnect = within(dialog).getByRole('button', { name: 'Se reconnecter' });
    const changeAccount = within(dialog).getByRole('link', { name: 'Changer de compte' });
    // The secondary action stands on the left of the primary one, both on the right.
    expect(changeAccount.parentElement).toBe(reconnect.parentElement);
    expect(
      changeAccount.compareDocumentPosition(reconnect) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Fermer' })).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: PAGES.drafts.title, hidden: true }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/brouillons');
    // jsdom shows the three navigations, which share their name: axe checks the dialog alone.
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('puts the focus on the password', async () => {
    const { dialog } = await openExpiredDrafts();

    expect(within(dialog).getByLabelText('Mot de passe')).toHaveFocus();
  });

  it('opens when the session expires while the user works on the page', async () => {
    openTestSession();
    await renderApp({ path: '/brouillons' });
    expect(screen.queryByRole('alertdialog')).toBeNull();

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(screen.getByRole('alertdialog', { name: 'Votre session a expiré' })).toBeVisible();
  });

  it('signs the same account in again, and leaves the user on the page', async () => {
    const bodies = recordLoginBodies();
    const { user, dialog, history } = await openExpiredDrafts();

    await user.type(within(dialog).getByLabelText('Mot de passe'), 'Lanterne2026');
    await user.click(within(dialog).getByRole('button', { name: 'Se reconnecter' }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    expect(bodies).toEqual([
      { email: 'camille@maisonlumen.fr', password: 'Lanterne2026', remember: false },
    ]);
    expect(sessionStore.getState().session?.user.email).toBe('camille@maisonlumen.fr');
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(history.location.pathname).toBe('/brouillons');
    expect(screen.getByRole('heading', { level: 1, name: PAGES.drafts.title })).toBeVisible();
  });

  it('keeps the choice to stay signed in of the expired session', async () => {
    const bodies = recordLoginBodies();
    const user = userEvent.setup();
    sessionStore.getState().openSession({ response: buildSessionResponse(), remember: true });
    await renderApp({ path: '/brouillons' });
    act(() => {
      sessionStore.getState().expireSession();
    });
    const dialog = screen.getByRole('alertdialog');

    await user.type(within(dialog).getByLabelText('Mot de passe'), 'Lanterne2026');
    await user.click(within(dialog).getByRole('button', { name: 'Se reconnecter' }));

    await waitFor(() => {
      expect(bodies).toEqual([expect.objectContaining({ remember: true })]);
    });
    await waitFor(() => {
      expect(sessionStore.getState().session?.remember).toBe(true);
    });
  });

  it('tells a wrong password, and stays open', async () => {
    const { user, dialog } = await openExpiredDrafts();

    await user.type(within(dialog).getByLabelText('Mot de passe'), 'Lanterne');
    await user.click(within(dialog).getByRole('button', { name: 'Se reconnecter' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Adresse e-mail ou mot de passe incorrect.',
    );
    expect(dialog).toBeVisible();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('asks for the password before sending anything', async () => {
    const bodies = recordLoginBodies();
    const { user, dialog } = await openExpiredDrafts();

    await user.click(within(dialog).getByRole('button', { name: 'Se reconnecter' }));

    expect(await within(dialog).findByText('Saisissez votre mot de passe.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Mot de passe')).toHaveAttribute('aria-invalid', 'true');
    expect(bodies).toEqual([]);
  });

  it('ties the button, at the bottom of the dialog, to the form of the fields', async () => {
    const { dialog } = await openExpiredDrafts();

    // Browsers then send the form with the Enter key from a field, which jsdom does not play.
    const button = within(dialog).getByRole('button', { name: 'Se reconnecter' });
    expect(button).toHaveAttribute('type', 'submit');
    expect((button as HTMLButtonElement).form).toBe(
      within(dialog).getByLabelText('Mot de passe').closest('form'),
    );
  });

  it('forgets the expired session and opens the sign-in page to change account', async () => {
    const { user, dialog, history } = await openExpiredDrafts();

    await user.click(within(dialog).getByRole('link', { name: 'Changer de compte' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.login.title }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/connexion');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('stays closed while the session is valid', async () => {
    openTestSession();

    await renderApp({ path: '/brouillons' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

/** Problem of an API without the sign-in with Google. */
const GOOGLE_UNAVAILABLE = {
  type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable',
  title: 'Sign-in with Google unavailable',
  status: 503,
};

/**
 * Records the bodies sent to the start of a sign-in with Google, which the mocks still answer:
 * they sign the account of the address in, and answer the page to come back to.
 *
 * @returns The bodies, filled as the requests leave.
 */
function recordGoogleBodies(): SentBodies {
  const bodies: SentBodies = [];
  server.use(
    http.post(apiUrl('/auth/google'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
  );
  return bodies;
}

/**
 * Opens the drafts with a session of an account without a password, as created with Google,
 * whose renewal the API refuses: the page opens under the dialog.
 *
 * @returns The user of the test, the dialog and the history of the app.
 */
async function openExpiredGoogleDrafts() {
  const user = userEvent.setup();
  openTestSession({ expiresInMs: 0, hasPassword: false });
  const view = await renderApp({ path: '/brouillons' });
  const dialog = screen.getByRole('alertdialog', { name: 'Votre session a expiré' });
  return { user, dialog, ...view };
}

describe('SessionExpiredDialog of an account without a password', () => {
  it('offers « Continuer avec Google » instead of the password, with the texts of the decision', async () => {
    const { dialog } = await openExpiredGoogleDrafts();

    expect(dialog).toHaveAccessibleDescription(
      'Par sécurité, Fanal vous déconnecte après une longue inactivité. Reconnectez-vous avec ' +
        'Google pour reprendre là où vous en étiez\u00a0: le texte en cours est conservé.',
    );
    expect(within(dialog).getByLabelText('Compte')).toHaveValue('camille@maisonlumen.fr');
    expect(within(dialog).getByLabelText('Compte')).toHaveAttribute('readonly');
    expect(within(dialog).queryByLabelText('Mot de passe')).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Se reconnecter' })).toBeNull();
    const google = within(dialog).getByRole('button', { name: 'Continuer avec Google' });
    expect(google).toHaveTextContent('GContinuer avec Google');
    const changeAccount = within(dialog).getByRole('link', { name: 'Changer de compte' });
    // « Changer de compte » stays on the left of the button, both on the right.
    expect(changeAccount.parentElement).toBe(google.parentElement);
    expect(
      changeAccount.compareDocumentPosition(google) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(dialog).queryByRole('alert')).toBeNull();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('swaps the fields of the two states without React warnings', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    openTestSession();
    await renderApp({ path: '/brouillons' });

    act(() => {
      sessionStore.getState().expireSession();
    });
    act(() => {
      openTestSession({ hasPassword: false });
    });
    act(() => {
      sessionStore.getState().expireSession();
    });

    const dialog = screen.getByRole('alertdialog', { name: 'Votre session a expiré' });
    expect(within(dialog).getByLabelText('Compte')).toHaveValue('camille@maisonlumen.fr');
    expect(within(dialog).queryByLabelText('Mot de passe')).toBeNull();
    act(() => {
      sessionStore.getState().closeSession();
    });
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('puts the focus on « Continuer avec Google »', async () => {
    const { dialog } = await openExpiredGoogleDrafts();

    expect(within(dialog).getByRole('button', { name: 'Continuer avec Google' })).toHaveFocus();
  });

  it('ties the button to the form of the account, which Enter sends from the field', async () => {
    const { dialog } = await openExpiredGoogleDrafts();

    const button = within(dialog).getByRole('button', { name: 'Continuer avec Google' });
    expect(button).toHaveAttribute('type', 'submit');
    expect((button as HTMLButtonElement).form).toBe(
      within(dialog).getByLabelText('Compte').closest('form'),
    );
  });

  it('signs the same account in again with Google, back on the page, draft kept', async () => {
    const bodies = recordGoogleBodies();
    const { user, dialog, history } = await openExpiredGoogleDrafts();
    composeDraftStore.getState().startDraft({ ownerId: DEMO_ACCOUNT.id });
    const draft = composeDraftStore.getState().draft;

    await user.click(within(dialog).getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    expect(bodies).toEqual([
      { remember: false, return_path: '/brouillons', email: 'camille@maisonlumen.fr' },
    ]);
    await waitFor(() => {
      expect(sessionStore.getState().session?.user.email).toBe('camille@maisonlumen.fr');
    });
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(history.location.pathname).toBe('/brouillons');
    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.drafts.title }),
    ).toBeVisible();
    expect(draft).not.toBeNull();
    expect(composeDraftStore.getState().draft).toBe(draft);
  });

  it('tells under the account why Google did not start, and stays open', async () => {
    server.use(
      http.post(apiUrl('/auth/google'), () =>
        HttpResponse.json(GOOGLE_UNAVAILABLE, {
          status: 503,
          headers: { 'Content-Type': 'application/problem+json' },
        }),
      ),
    );
    const { user, dialog } = await openExpiredGoogleDrafts();

    await user.click(within(dialog).getByRole('button', { name: 'Continuer avec Google' }));

    const callout = await within(dialog).findByRole('status');
    expect(callout).toHaveTextContent(
      'La connexion avec Google n’est pas disponible pour le moment. Réessayez dans quelques minutes : le texte en cours reste conservé.',
    );
    expect(callout).not.toHaveTextContent('Connectez-vous avec votre e-mail');
    expect(dialog).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Continuer avec Google' })).toBeEnabled();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('tells a server out of reach with the text of the sign-in page', async () => {
    server.use(http.post(apiUrl('/auth/google'), () => HttpResponse.error()));
    const { user, dialog } = await openExpiredGoogleDrafts();

    await user.click(within(dialog).getByRole('button', { name: 'Continuer avec Google' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      GOOGLE_ERROR_CALLOUTS.unreachable.message,
    );
    expect(dialog).toBeVisible();
  });

  it('forgets the expired session and opens the sign-in page to change account', async () => {
    const bodies = recordGoogleBodies();
    const { user, dialog, history } = await openExpiredGoogleDrafts();

    await user.click(within(dialog).getByRole('link', { name: 'Changer de compte' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.login.title }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(bodies).toEqual([]);
  });
});
