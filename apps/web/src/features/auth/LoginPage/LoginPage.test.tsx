import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { mockAuthState } from '../../../mocks/auth/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { type DeletionResult, deletionResultStore } from '../store/deletionResultStore';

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
 * Opens the sign-in page, fills the form and sends it.
 *
 * @param params The address and the password to type.
 * @returns The user of the test and the history of the app.
 */
async function signIn({ email, password }: { email: string; password: string }) {
  const user = userEvent.setup();
  const view = await renderApp({ path: '/connexion' });
  await user.type(screen.getByLabelText('Adresse e-mail'), email);
  await user.type(screen.getByLabelText('Mot de passe'), password);
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
  return { user, ...view };
}

describe('LoginPage', () => {
  it('shows the texts of the Login mockup, without violation', async () => {
    const { container } = await renderApp({ path: '/connexion' });

    expect(screen.getByRole('heading', { level: 1, name: 'Se connecter' })).toBeInTheDocument();
    expect(screen.getByText('Content de vous revoir.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Fanal' })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }),
    ).toBeChecked();
    expect(screen.getByText('Pas encore de compte ?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toBeInTheDocument();
    expect(document.title).toBe('Fanal, connexion');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each<{ result: DeletionResult; title: string; otherTitle: string }>([
    { result: 'deleted', title: 'Compte supprimé', otherTitle: 'Suppression à vérifier' },
    { result: 'unconfirmed', title: 'Suppression à vérifier', otherTitle: 'Compte supprimé' },
  ])('tells once, in place of its welcome, « $title »', async ({ result, title, otherTitle }) => {
    deletionResultStore.getState().announce(result);
    const { container, history, unmount } = await renderApp({ path: '/connexion' });

    const message = screen.getByRole('status');
    expect(message).toHaveTextContent(title);
    expect(message).toHaveFocus();
    expect(screen.queryByText(otherTitle)).not.toBeInTheDocument();
    expect(screen.queryByText('Content de vous revoir.')).not.toBeInTheDocument();
    expect(history.location.href).toBe('/connexion');
    expect(await findAxeViolations(container)).toEqual([]);
    unmount();

    await renderApp({ path: '/connexion' });
    expect(screen.getByText('Content de vous revoir.')).toBeInTheDocument();
    expect(screen.queryByText(title)).not.toBeInTheDocument();
  });

  it('links to the password reset and to the sign-up', async () => {
    await renderApp({ path: '/connexion' });

    expect(screen.getByRole('link', { name: 'Mot de passe oublié\u00a0?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
  });

  it('ends with the legal links, as the Login mockup', async () => {
    await renderApp({ path: '/connexion' });

    const legalLinks = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(legalLinks.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(legalLinks.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });

  it('asks for the address and the password before sending anything', async () => {
    const bodies = recordLoginBodies();
    const user = userEvent.setup();
    await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    const email = screen.getByLabelText('Adresse e-mail');
    expect(email).toHaveAccessibleDescription('Saisissez votre adresse e-mail.');
    expect(email).toHaveFocus();
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      'Saisissez votre mot de passe.',
    );
    expect(bodies).toEqual([]);
  });

  it('tells the end of the address is missing, then clears it once typed', async () => {
    const { user } = await signIn({ email: 'camille@maisonlumen', password: 'Lanterne2026' });
    const email = screen.getByLabelText('Adresse e-mail');

    expect(email).toHaveAccessibleDescription(
      'Il manque la fin de l’adresse, par exemple .fr ou .com.',
    );

    await user.type(email, '.fr');

    expect(email).not.toHaveAttribute('aria-invalid');
  });

  it('signs in, keeps the session and opens the dashboard', async () => {
    const bodies = recordLoginBodies();
    const { history } = await signIn({
      email: ' Camille@MaisonLumen.fr ',
      password: 'Lanterne2026',
    });

    await waitFor(() => {
      expect(history.location.pathname).toBe('/');
    });
    expect(bodies).toEqual([
      { email: 'Camille@MaisonLumen.fr', password: 'Lanterne2026', remember: true },
    ]);
    expect(sessionStore.getState().session?.user.name).toBe('Camille Roux');
  });

  it('sends remember: false once the box is unticked', async () => {
    const bodies = recordLoginBodies();
    const user = userEvent.setup();
    await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }));
    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026{Enter}');

    await waitFor(() => {
      expect(bodies).toEqual([
        { email: 'camille@maisonlumen.fr', password: 'Lanterne2026', remember: false },
      ]);
    });
  });

  it('tells a wrong password, and stays on the page', async () => {
    const { history } = await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Adresse e-mail ou mot de passe incorrect.',
    );
    expect(history.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().session).toBeNull();
  });

  it('forgets the error once sent again', async () => {
    const { user } = await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });
    await screen.findByRole('alert');

    await user.type(screen.getByLabelText('Mot de passe'), '2026');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('tells the wait after too many attempts', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '540' } },
        ),
      ),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 9 minutes.',
    );
  });

  it('tells the server does not answer when the network is lost', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => HttpResponse.error()));

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('marks the field that the API refused', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'password', code: 'string_too_long', message: 'Too long.' }],
          },
          { status: 422 },
        ),
      ),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    const password = screen.getByLabelText('Mot de passe');
    await waitFor(() => {
      expect(password).toHaveAccessibleDescription(
        'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      );
    });
    expect(password).toHaveFocus();
  });

  it('puts « Continuer avec Google » and its separator between the heading and the form', async () => {
    await renderApp({ path: '/connexion' });

    const heading = screen.getByRole('heading', { level: 1, name: 'Se connecter' });
    const google = screen.getByRole('button', { name: 'Continuer avec Google' });
    const separator = screen.getByText('ou avec votre e-mail');
    const email = screen.getByLabelText('Adresse e-mail');
    expect(heading.compareDocumentPosition(google)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(google.compareDocumentPosition(separator)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(separator.compareDocumentPosition(email)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(email.closest('form')).not.toContainElement(google);
  });

  it('signs in with Google, with the choice of the box, and opens the page asked for', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/connexion?retour=%2Fbrouillons' });

    await user.click(screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }));
    await user.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/brouillons');
    });
    await waitFor(() => {
      expect(sessionStore.getState().session?.user.name).toBe('Camille Roux');
    });
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(false);
  });

  it('tells why the sign-in with Google failed, and drops the reason from the address', async () => {
    const { history } = await renderApp({
      path: '/connexion?echec=sans-espace&retour=%2Fbrouillons',
    });

    expect(
      await screen.findByText(
        'Ce compte n’appartient à aucun espace de travail. Demandez une invitation à un administrateur de votre équipe.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(history.location.search).toBe('?retour=%2Fbrouillons');
    });
    expect(history.location.pathname).toBe('/connexion');
  });

  it('ignores a reason of the address that the API does not write', async () => {
    await renderApp({ path: '/connexion?echec=access_denied' });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('puts the box of the demo between "Se connecter" and the link to the sign-up', async () => {
    await renderApp({ path: '/connexion' });

    const box = screen.getByRole('region', { name: 'Découvrir sans compte' });
    const submit = screen.getByRole('button', { name: 'Se connecter' });
    const signUp = screen.getByText('Pas encore de compte ?');
    expect(submit.compareDocumentPosition(box)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(box.compareDocumentPosition(signUp)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(submit.closest('form')).not.toContainElement(box);
  });

  it('opens the dashboard of the demo, whatever page it was asked to return to', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/connexion?retour=%2Fcalendrier' });

    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/');
    });
    expect(sessionStore.getState().session).toMatchObject({
      user: { name: 'Visiteur Démo' },
      remember: false,
    });
  });

  it('keeps the sign-in form usable while the demo opens', async () => {
    let answer: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/auth/demo'), async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));
    await screen.findByRole('button', { name: 'Ouverture de la démo…' });
    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.click(screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }));

    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('camille@maisonlumen.fr');
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeEnabled();
    answer();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La démo ne répond pas pour le moment. Réessayez dans un instant.',
    );
  });

  it('disables its button while the sign-in is on its way', async () => {
    let answer: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/auth/login'), async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return HttpResponse.json({ status: 401 }, { status: 401 });
      }),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    const button = screen.getByRole('button', { name: 'Se connecter' });
    await waitFor(() => {
      expect(button).toBeDisabled();
    });
    answer();
    await waitFor(() => {
      expect(button).toBeEnabled();
    });
  });
});
