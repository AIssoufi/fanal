import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { logIn } from '../../../api/auth';
import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { renderApp } from '../../../test/router';
import {
  openDemoTestSession,
  openGoogleSignUpTestSession,
  openSignUpTestSession,
  signInWithMocks,
  TEST_SIGN_UP,
} from '../../../test/session';

/** Title of the server error page. */
const SERVER_ERROR_TITLE = 'Fanal ne répond pas pour le moment';

/** Title of the confirmation of a deletion, with its no-break space. */
const DELETION_TITLE = /^Supprimer votre compte\s\?$/;

describe('ProfilePage', () => {
  it('shows the profile read from the API, in the layout', async () => {
    await signInWithMocks();
    await renderApp({ path: '/profil' });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument();
    expect(document.title).toBe('Fanal, mon profil');
    expect(within(main).getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue(
      'Camille Roux',
    );
    expect(within(main).getByRole('combobox', { name: 'Fuseau horaire' })).toHaveValue(
      'Europe/Paris',
    );
    expect(within(main).getByText(/^Session ouverte sur cet ordinateur depuis le /)).toBeVisible();
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it('shows the profile of Visiteur Démo, locked, under the banner of the demo', async () => {
    await openDemoTestSession();
    await renderApp({ path: '/profil' });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('note', { name: 'Démo' })).toBeInTheDocument();
    expect(within(main).getByRole('textbox', { name: 'Adresse e-mail' })).toHaveValue(
      'demo@maisonlumen.fr',
    );
    expect(within(main).getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAttribute(
      'readonly',
    );
    expect(within(main).getByText('Rédacteur')).toBeInTheDocument();
    expect(within(main).getByText(/^Dans la démo depuis \d{2} h \d{2}\. /)).toBeVisible();
    expect(within(main).getByRole('button', { name: 'Quitter la démo' })).toBeInTheDocument();
  });

  it('lets an account created with Google choose a password, which then signs in', async () => {
    const user = userEvent.setup();
    const { user: jade } = await openGoogleSignUpTestSession();
    await renderApp({ path: '/profil' });

    const heading = within(screen.getByRole('main')).getByRole('heading', {
      level: 2,
      name: 'Mot de passe',
    });
    const card = within(heading.closest('section') ?? document.body);
    expect(
      card.getByText(
        'Vous vous connectez avec Google. Ajoutez un mot de passe pour pouvoir aussi vous connecter avec votre e-mail.',
      ),
    ).toBeInTheDocument();

    await user.click(card.getByRole('button', { name: 'Choisir un mot de passe' }));
    await user.type(card.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(card.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect(await card.findByText('Mot de passe enregistré à l’instant.')).toBeInTheDocument();
    expect(card.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveFocus();
    expect(sessionStore.getState().session?.user.has_password).toBe(true);
    const signIn = await logIn({ email: jade.email, password: 'Phare2027', remember: false });
    expect(signIn.user.has_password).toBe(true);
  });

  it('names the button of the first password apart from the "Enregistrer" of the header', async () => {
    const user = userEvent.setup();
    await openGoogleSignUpTestSession();
    await renderApp({ path: '/profil' });

    const heading = within(screen.getByRole('main')).getByRole('heading', {
      level: 2,
      name: 'Mot de passe',
    });
    const card = within(heading.closest('section') ?? document.body);
    await user.click(card.getByRole('button', { name: 'Choisir un mot de passe' }));

    expect(card.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeInTheDocument();
    expect(card.queryByRole('button', { name: 'Enregistrer' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Enregistrer' })).toHaveLength(1);
  });

  it('shows the new name in the navigation once saved', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    await renderApp({ path: '/profil' });

    const name = screen.getByRole('textbox', { name: 'Prénom et nom' });
    await user.clear(name);
    await user.type(name, 'Camille Roux-Lemaire');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Modifications enregistrées')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Camille Roux-Lemaire, Mon profil' }),
    ).toBeInTheDocument();
  });

  it('signs out from the "Session" card, to the sign-in page', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    const { history } = await renderApp({ path: '/profil' });

    await user.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Se déconnecter' }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Se connecter' }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().session).toBeNull();
  });

  it('deletes the account, says it once on the sign-in page and refuses the next sign-in', async () => {
    const user = userEvent.setup();
    const { email, password } = TEST_SIGN_UP;
    await openSignUpTestSession();
    const { history } = await renderApp({ path: '/profil' });
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    const dialog = within(await screen.findByRole('dialog', { name: DELETION_TITLE }));
    await user.type(dialog.getByLabelText('Mot de passe'), password);
    await user.click(dialog.getByRole('button', { name: 'Supprimer définitivement' }));

    expect(await screen.findByText('Compte supprimé')).toBeInTheDocument();
    expect(history.location.href).toBe('/connexion');
    await waitFor(() => {
      expect(sessionStore.getState().session).toBeNull();
    });
    await expect(logIn({ email, password, remember: false })).rejects.toMatchObject({
      status: 401,
    });
  });

  it('comes back from Google to the confirmation, and leaves the outcome out of the address', async () => {
    const user = userEvent.setup();
    await openGoogleSignUpTestSession();
    const { history } = await renderApp({ path: '/profil' });
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    await user.click(await screen.findByRole('button', { name: 'Continuer avec Google' }));

    expect(await screen.findByText('Identité confirmée')).toBeInTheDocument();
    await waitFor(() => {
      expect(history.location.href).toBe('/profil');
    });
    await user.click(screen.getByRole('button', { name: 'Garder mon compte' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the confirmation on a page loaded with a refusal of Google', async () => {
    await openGoogleSignUpTestSession();
    const { history } = await renderApp({ path: '/profil?suppression=refus' });

    expect(
      await screen.findByText('Connexion avec Google annulée. Rien n’est supprimé.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(history.location.href).toBe('/profil');
    });
  });

  it.each(['/profil', '/profil?suppression=confirme'])(
    'offers no deletion to the shared account of the demo on %s',
    async (path) => {
      await openDemoTestSession();
      await renderApp({ path });

      expect(await screen.findByText(/il ne se supprime pas et revient à zéro/)).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Supprimer mon compte' })).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
    },
  );

  it('shows the server error page when the API fails the read, then the page once it answers', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/me'), () => new HttpResponse(null, { status: 503 })));
    await signInWithMocks();
    await renderApp({ path: '/profil' });

    expect(
      await screen.findByRole('heading', { level: 1, name: SERVER_ERROR_TITLE }),
    ).toBeInTheDocument();

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument();
    });
    vi.restoreAllMocks();
  });
});
