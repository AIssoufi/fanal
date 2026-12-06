import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { DEMO_INVITATION } from '../../../mocks/team/constants';
import { createDemoInvitation } from '../../../mocks/team/invitations';
import { mockTeamState } from '../../../mocks/team/state';
import { renderApp } from '../../../test/router';

describe('InvitationPage', () => {
  it('lets Léa join Maison Lumen, then opens the dashboard of the workspace', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: `/invitation?jeton=${DEMO_INVITATION.token}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rejoindre Maison Lumen' }),
    ).toBeVisible();
    expect(document.title).toBe('Fanal, invitation');
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Bonjour Léa' })).toBeVisible();
    expect(history.location.pathname).toBe('/');
    expect(await screen.findByText('Bienvenue dans Maison Lumen')).toBeVisible();
    expect(screen.getByText('Vous avez rejoint l’espace avec le rôle rédacteur.')).toBeVisible();
  });

  it('links to the legal pages from the terms and under the card', async () => {
    await renderApp({ path: `/invitation?jeton=${DEMO_INVITATION.token}` });

    expect(
      await screen.findByRole('link', { name: 'conditions d’utilisation (nouvel onglet)' }),
    ).toHaveAttribute('href', '/mentions-legales#conditions');
    expect(
      screen.getByRole('link', { name: 'politique de confidentialité (nouvel onglet)' }),
    ).toHaveAttribute('href', '/confidentialite');
    const legalLinks = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(legalLinks.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(legalLinks.getByRole('link', { name: 'Confidentialité' })).toBeInTheDocument();
  });

  it('starts again for another link opened in the same tab', async () => {
    const user = userEvent.setup();
    const token = 'mock-invitation-hugo';
    mockTeamState.invitations.push({
      ...createDemoInvitation(Date.now()),
      email: 'hugo.petit@maisonlumen.fr',
      token,
    });
    const { history } = await renderApp({ path: `/invitation?jeton=${DEMO_INVITATION.token}` });
    await user.type(await screen.findByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');

    act(() => {
      history.push(`/invitation?jeton=${token}`);
    });

    expect(await screen.findByDisplayValue('hugo.petit@maisonlumen.fr')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('');
  });

  it.each([
    ['an unknown link', '/invitation?jeton=inconnu'],
    ['a link without a token', '/invitation'],
    ['a blank token', '/invitation?jeton=%20%20'],
  ])('tells %s that it no longer works', async (_case, path) => {
    await renderApp({ path });

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Ce lien d’invitation ne fonctionne plus',
      }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toBeVisible();
  });
});
