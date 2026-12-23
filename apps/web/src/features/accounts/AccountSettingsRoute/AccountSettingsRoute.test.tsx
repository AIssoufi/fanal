import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { renderApp } from '../../../test/router';
import {
  openDemoAdminTestSession,
  openDemoTestSession,
  openViewerTestSession,
  signInWithMocks,
} from '../../../test/session';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris, as the mockups. */
const NOW = new Date('2026-12-03T07:00:00Z');

/** Sentence of the API that refuses to change the networks to the shared account of the demo. */
const DEMO_REFUSAL =
  'Compte de démonstration partagé : les réseaux connectés ne se changent pas. Rien n’est changé.';

/** Address of the settings of the Facebook page of Maison Lumen. */
const FACEBOOK_SETTINGS = `/comptes/${MOCK_SOCIAL_ACCOUNTS.facebook}`;

/**
 * Returns the card of the Facebook page, among the connected accounts.
 *
 * @returns The card, whose name is the name of the account in Fanal.
 */
async function findFacebookCard() {
  const accounts = await screen.findByRole('region', { name: 'Comptes connectés' });
  const cards = within(accounts).getAllByRole('article');
  const card = cards.find((article) => within(article).queryByText(/^Facebook · /u));
  if (!card) {
    throw new Error('The page shows no Facebook card.');
  }
  return card;
}

describe('AccountSettingsRoute', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens the settings from « Paramètres », over the accounts page, and closes back to it', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes' });
    const settingsLink = within(await findFacebookCard()).getByRole('link', { name: 'Paramètres' });

    await userEvent.click(settingsLink);

    const dialog = await screen.findByRole('dialog', { name: 'Paramètres du compte' });
    expect(history.location.pathname).toBe(FACEBOOK_SETTINGS);
    expect(document.title).toBe('Fanal, paramètres du compte');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Comptes et équipe', hidden: true }),
    ).toBeInTheDocument();

    const [, close] = within(dialog).getAllByRole('button', { name: 'Fermer' });
    await userEvent.click(close ?? dialog);

    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.title).toBe('Fanal, comptes');
    // jsdom gives no focus back on the close of a dialog: the Playwright journey of the accounts
    // checks that « Paramètres » takes it again.
    expect(settingsLink).toBeVisible();
  });

  it('opens on the address of an account, and renames its card once saved', async () => {
    await signInWithMocks();
    await renderApp({ path: FACEBOOK_SETTINGS });
    const dialog = await screen.findByRole('dialog', { name: 'Paramètres du compte' });
    const name = within(dialog).getByRole('textbox', { name: 'Nom affiché dans Fanal' });

    await userEvent.clear(name);
    await userEvent.type(name, 'Lumen Boutique');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(await within(dialog).findByText('Modifications enregistrées')).toBeInTheDocument();
    const card = await findFacebookCard();
    expect(within(card).getByRole('heading', { level: 3, hidden: true })).toHaveTextContent(
      'Lumen Boutique',
    );
  });

  it.each(['7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60', 'maison-lumen-facebook'])(
    'shows the not found page for the account %s, which the workspace does not have',
    async (accountId) => {
      await signInWithMocks();
      await renderApp({ path: `/comptes/${accountId}` });

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).toBeNull();
    },
  );

  it('disconnects the account, back to the page title, without its card', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: FACEBOOK_SETTINGS });
    const dialog = await screen.findByRole('dialog', { name: 'Paramètres du compte' });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Déconnecter' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Oui, déconnecter' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Comptes et équipe' })).toHaveFocus();
    expect(
      await screen.findByText('Compte déconnecté : Fanal ne publie plus sur ce compte.'),
    ).toBeInTheDocument();
    const accounts = screen.getByRole('region', { name: 'Comptes connectés' });
    await waitFor(() => {
      expect(within(accounts).getAllByRole('article')).toHaveLength(4);
    });
    expect(within(accounts).queryByText(/^Facebook · /u)).toBeNull();
    expect(within(accounts).getByText('4 comptes, 1 à reconnecter')).toBeInTheDocument();
    // The 4 scheduled posts of the page went back to the drafts, which the sidebar counts.
    const [sidebar] = screen.getAllByRole('navigation', { name: 'Navigation principale' });
    await waitFor(() => {
      expect(
        within(sidebar ?? document.body).getByRole('link', { name: /^Brouillons/u }),
      ).toHaveTextContent('8');
    });
  });

  it.each([
    { member: 'a member who is not an admin', signIn: openViewerTestSession },
    { member: 'an editor of the demo', signIn: openDemoTestSession },
    { member: 'an admin of the demo', signIn: openDemoAdminTestSession },
  ])('sends $member back to the accounts', async ({ signIn }) => {
    await signIn();
    const { history } = await renderApp({ path: FACEBOOK_SETTINGS });

    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(await findFacebookCard()).queryByRole('link')).toBeNull();
  });

  it('shows the server error page when the accounts cannot be read', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/accounts'), () => HttpResponse.json({}, { status: 503 })));

    await renderApp({ path: FACEBOOK_SETTINGS });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });

  it('closes the settings that the demo refuses to change, back to the values of the API', async () => {
    await openDemoAdminTestSession({ isDemoKnown: false });
    const { history } = await renderApp({ path: FACEBOOK_SETTINGS });
    const dialog = await screen.findByRole('dialog', { name: 'Paramètres du compte' });
    const name = within(dialog).getByRole('textbox', { name: 'Nom affiché dans Fanal' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Lumen Boutique');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText(DEMO_REFUSAL)).toBeInTheDocument();
    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    const card = await findFacebookCard();
    expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent('Maison Lumen');

    await userEvent.click(within(card).getByRole('link', { name: 'Paramètres' }));

    const reopened = await screen.findByRole('dialog', { name: 'Paramètres du compte' });
    expect(within(reopened).getByRole('textbox', { name: 'Nom affiché dans Fanal' })).toHaveValue(
      'Maison Lumen',
    );
  });
});
