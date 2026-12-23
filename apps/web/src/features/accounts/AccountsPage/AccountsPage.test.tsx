import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { mockAccountsState } from '../../../mocks/accounts/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import {
  openDemoAdminTestSession,
  openDemoTestSession,
  openViewerTestSession,
  signInWithMocks,
} from '../../../test/session';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris, as the Accounts mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

/** Sentence of the Reconnect mockup under « Publications concernées ». */
const AFFECTED =
  '2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire.';

/** Sentence of the DemoRoles mockup above the connected accounts. */
const DEMO_SENTENCE = 'Compte de démonstration partagé : les réseaux connectés ne se changent pas.';

/** Sentence of the API that refuses to change the networks to the shared account of the demo. */
const DEMO_REFUSAL =
  'Compte de démonstration partagé : les réseaux connectés ne se changent pas. Rien n’est changé.';

/**
 * Returns the section of the connected accounts, once read.
 *
 * @returns The section « Comptes connectés ».
 */
async function findAccountsSection() {
  return screen.findByRole('region', { name: 'Comptes connectés' });
}

/**
 * Returns the region of the toasts.
 *
 * @returns The region « Notifications ».
 */
function toasts() {
  return screen.getByRole('region', { name: 'Notifications' });
}

describe('AccountsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the accounts, then the team, under the name of the workspace', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes' });

    const main = screen.getByRole('main');
    const title = within(main).getByRole('heading', { level: 1, name: 'Comptes et équipe' });
    const header = title.closest('header');
    expect(header).toHaveTextContent(/^Espace de travail Maison LumenComptes et équipe/u);
    expect(
      within(header ?? main).getByRole('button', { name: 'Connecter un compte' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, comptes');
    const accounts = await findAccountsSection();
    expect(within(accounts).getAllByRole('article')).toHaveLength(MOCK_ACCOUNTS.length);
    expect(
      within(accounts).getByRole('button', { name: /^Ajouter un compte /u }),
    ).toBeInTheDocument();
    const team = await within(main).findByRole('heading', { name: 'Équipe' });
    expect(accounts.compareDocumentPosition(team) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('offers no connection to a viewer', async () => {
    await openViewerTestSession();
    await renderApp({ path: '/comptes' });

    const accounts = await findAccountsSection();
    expect(within(accounts).getAllByRole('article')).toHaveLength(MOCK_ACCOUNTS.length);
    expect(screen.queryByRole('button', { name: 'Connecter un compte' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ajouter un compte /u })).not.toBeInTheDocument();
    expect(within(accounts).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reconnecter' })).not.toBeInTheDocument();
  });

  it.each([
    { role: 'an editor', signIn: openDemoTestSession },
    { role: 'an admin', signIn: openDemoAdminTestSession },
  ])('lets $role of the demo read the accounts, and says why they do not change', async (demo) => {
    await demo.signIn();
    await renderApp({ path: `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}` });

    const accounts = await findAccountsSection();
    const [firstCard] = within(accounts).getAllByRole('article');
    const sentence = within(accounts).getByText(DEMO_SENTENCE);
    expect(
      sentence.compareDocumentPosition(firstCard ?? accounts) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(accounts).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    expect(within(accounts).queryByRole('button')).toBeNull();
    expect(within(accounts).queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Connecter un compte' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('says nothing of the demo to an admin outside of it', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes' });

    await findAccountsSection();
    expect(screen.queryByText(DEMO_SENTENCE)).toBeNull();
  });

  it('reconnects the TikTok account that expires, then tells it renewed', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes' });
    const accounts = await findAccountsSection();
    expect(within(accounts).getByText('5 comptes, 1 à reconnecter')).toBeInTheDocument();
    const tiktok = within(accounts).getByRole('article', { name: 'lumen.atelier' });
    expect(within(tiktok).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();

    await userEvent.click(within(tiktok).getByRole('button', { name: 'Reconnecter' }));

    const dialog = screen.getByRole('dialog', { name: 'Reconnecter TikTok' });
    expect(within(dialog).getByText('Expire dans 5 jours')).toBeInTheDocument();
    expect(await within(dialog).findByText(AFFECTED)).toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Renouveler la connexion' }));

    const done = await screen.findByRole('dialog', { name: 'Compte reconnecté' });
    expect(history.location.search).toBe(`?reconnecte=${MOCK_SOCIAL_ACCOUNTS.tiktok}`);
    expect(
      within(done).getByText(
        'Connexion renouvelée. Les publications programmées sur ce compte partiront normalement.',
      ),
    ).toHaveFocus();
    await waitFor(() => {
      expect(within(accounts).getByText('5 comptes connectés')).toBeInTheDocument();
    });
    expect(within(tiktok).getByText('Connecté')).toBeInTheDocument();

    await userEvent.click(within(done).getByRole('button', { name: 'Retour aux comptes' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(history.location.search).toBe('');
    expect(within(tiktok).queryByRole('button', { name: 'Reconnecter' })).not.toBeInTheDocument();
  });

  it('closes the Reconnect dialog that the demo refuses, and tells why on the page', async () => {
    await openDemoAdminTestSession({ isDemoKnown: false });
    const { history } = await renderApp({ path: '/comptes' });
    const accounts = await findAccountsSection();
    await userEvent.click(within(accounts).getByRole('button', { name: 'Reconnecter' }));

    await userEvent.click(screen.getByRole('button', { name: 'Renouveler la connexion' }));

    expect(await within(toasts()).findByText(DEMO_REFUSAL)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(history.location.search).toBe('');
    expect(within(accounts).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    await userEvent.click(within(toasts()).getByRole('button', { name: 'Fermer' }));
    await waitFor(() => {
      expect(screen.queryByText(DEMO_REFUSAL)).toBeNull();
    });
  });

  it('closes the Reconnect dialog with « Plus tard », without reconnecting', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes' });
    const accounts = await findAccountsSection();

    await userEvent.click(within(accounts).getByRole('button', { name: 'Reconnecter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(history.location.search).toBe('');
    expect(within(accounts).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
  });

  it('opens the Reconnect dialog of the account that the dashboard names', async () => {
    await signInWithMocks();
    const { history } = await renderApp({
      path: `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}`,
    });

    const dialog = await screen.findByRole('dialog', { name: 'Reconnecter TikTok' });
    expect(within(dialog).getByText('Expire dans 5 jours')).toBeInTheDocument();
    expect(await within(dialog).findByText(AFFECTED)).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Plus tard' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(history.location.search).toBe('');
  });

  it('opens no dialog for an account that the list does not know', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?reconnecter=7a1b2c3d-0099-4e5f-8a6b-1c2d3e4f5a60' });

    await findAccountsSection();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens no Reconnect dialog for a viewer', async () => {
    await openViewerTestSession();
    await renderApp({ path: `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}` });

    await findAccountsSection();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens on « Compte reconnecté » when the network sends the browser back', async () => {
    const postReads: string[] = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname.endsWith('/posts') && url.searchParams.has('network')) {
        postReads.push(url.search);
      }
    });
    await signInWithMocks();
    await renderApp({ path: `/comptes?reconnecte=${MOCK_SOCIAL_ACCOUNTS.tiktok}` });

    const dialog = await screen.findByRole('dialog', { name: 'Compte reconnecté' });
    expect(await within(dialog).findByText('lumen.atelier')).toBeInTheDocument();
    expect(within(dialog).getByText('Connecté')).toBeInTheDocument();
    expect(within(dialog).queryByText('Publications concernées')).not.toBeInTheDocument();
    server.events.removeAllListeners();
    // The posts that the expiry would stop are read only before the renewal.
    expect(postReads).toEqual([]);
  });

  it('never shows the account chosen as renewed when the network renewed another', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes' });
    const accounts = await findAccountsSection();
    await userEvent.click(within(accounts).getByRole('button', { name: 'Reconnecter' }));
    expect(screen.getByRole('dialog', { name: 'Reconnecter TikTok' })).toBeInTheDocument();

    act(() => {
      history.push('/comptes?reconnecte=7a1b2c3d-0099-4e5f-8a6b-1c2d3e4f5a60');
    });

    const dialog = await screen.findByRole('dialog', { name: 'Compte reconnecté' });
    expect(within(dialog).queryByText('lumen.atelier')).not.toBeInTheDocument();
  });

  it('tells an account renewed that the list does not know', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?reconnecte=7a1b2c3d-0099-4e5f-8a6b-1c2d3e4f5a60' });

    const dialog = await screen.findByRole('dialog', { name: 'Compte reconnecté' });
    expect(
      within(dialog).getByText(
        'Connexion renouvelée. Les publications programmées sur ce compte partiront normalement.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText('Connecté')).not.toBeInTheDocument();
  });

  it('connects a YouTube account, then shows it in the list', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes' });
    await findAccountsSection();

    await userEvent.click(screen.getByRole('button', { name: 'Connecter un compte' }));
    expect(screen.getByRole('dialog', { name: 'Connecter un compte' })).toBeInTheDocument();
    expect(
      screen.getByText('Choisissez le réseau du compte à ajouter à l’espace Maison Lumen.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'YouTube Chaîne' }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Connecter le compte' }));

    const dialog = await screen.findByRole('dialog', { name: 'C’est fait' });
    const added = mockAccountsState.accounts.at(-1);
    expect(history.location.search).toBe(`?connecte=${added?.id ?? ''}`);
    expect(await within(dialog).findByText('Compte YouTube connecté')).toBeInTheDocument();
    const accounts = await findAccountsSection();
    await waitFor(() => {
      expect(within(accounts).getAllByRole('article')).toHaveLength(MOCK_ACCOUNTS.length + 1);
    });
    expect(within(accounts).getByText('6 comptes, 1 à reconnecter')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Retour aux comptes' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(history.location.pathname).toBe('/comptes');
    expect(history.location.search).toBe('');
  });

  it('opens the dialog from the tile, at its first step each time', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes' });
    const accounts = await findAccountsSection();

    await userEvent.click(within(accounts).getByRole('button', { name: /^Ajouter un compte /u }));
    await userEvent.click(screen.getByRole('button', { name: 'X Compte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(screen.getByRole('dialog', { name: 'Autoriser Fanal' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await userEvent.click(within(accounts).getByRole('button', { name: /^Ajouter un compte /u }));

    expect(screen.getByRole('dialog', { name: 'Connecter un compte' })).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });

  it('opens on « C’est fait » when the network sends the browser back with an account', async () => {
    await signInWithMocks();
    await renderApp({ path: `/comptes?connecte=${MOCK_SOCIAL_ACCOUNTS.facebook}` });

    const dialog = await screen.findByRole('dialog', { name: 'C’est fait' });
    expect(within(dialog).getByText('TERMINÉ')).toBeInTheDocument();
    expect(await within(dialog).findByText('Compte Facebook connecté')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Créer une publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
  });

  it('tells an account added that the list does not know', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?connecte=7a1b2c3d-0099-4e5f-8a6b-1c2d3e4f5a60' });

    const dialog = await screen.findByRole('dialog', { name: 'C’est fait' });
    expect(within(dialog).getByText('Compte connecté')).toBeInTheDocument();
  });

  it('ignores an account id that is not one', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?connecte=abc' });

    await findAccountsSection();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tells a connection refused on the network, once, and drops the reason', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes?echec=refus&reseau=linkedin' });

    expect(
      await within(toasts()).findByText('Connexion annulée : LinkedIn n’a pas autorisé Fanal.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(history.location.search).toBe('');
    });
    expect(within(toasts()).getAllByRole('status')).toHaveLength(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ignores an unknown reason', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?echec=autre' });

    await findAccountsSection();
    expect(toasts()).toBeEmptyDOMElement();
  });

  it('shows the server error page when the accounts cannot be read', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/accounts'), () => HttpResponse.json({}, { status: 503 })));

    await renderApp({ path: '/comptes' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });

  it('shows the server error page when the team cannot be read', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/members'), () => HttpResponse.json({}, { status: 503 })));

    await renderApp({ path: '/comptes' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});
