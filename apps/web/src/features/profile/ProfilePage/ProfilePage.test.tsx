import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { renderApp } from '../../../test/router';
import { openDemoTestSession, signInWithMocks } from '../../../test/session';

/** Title of the server error page. */
const SERVER_ERROR_TITLE = 'Fanal ne répond pas pour le moment';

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
