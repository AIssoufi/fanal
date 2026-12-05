import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { mockAccountsState } from '../../../mocks/accounts/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openViewerTestSession, signInWithMocks } from '../../../test/session';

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
    await userEvent.click(screen.getByRole('button', { name: 'Continuer vers YouTube' }));

    const dialog = await screen.findByRole('dialog', { name: 'C’est fait' });
    const added = mockAccountsState.accounts.at(-1);
    expect(history.location.search).toBe(`?connecte=${added?.id ?? ''}`);
    expect(await within(dialog).findByText('Compte YouTube ajouté')).toBeInTheDocument();
    const accounts = await findAccountsSection();
    await waitFor(() => {
      expect(within(accounts).getAllByRole('article')).toHaveLength(MOCK_ACCOUNTS.length + 1);
    });
    expect(within(accounts).getByText('6 comptes, tous à jour')).toBeInTheDocument();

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
    expect(await within(dialog).findByText('Compte Facebook ajouté')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Créer une publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
  });

  it('tells an account added that the list does not know', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?connecte=7a1b2c3d-0099-4e5f-8a6b-1c2d3e4f5a60' });

    const dialog = await screen.findByRole('dialog', { name: 'C’est fait' });
    expect(within(dialog).getByText('Compte ajouté')).toBeInTheDocument();
  });

  it('ignores an account id that is not one', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes?connecte=abc' });

    await findAccountsSection();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tells a connection refused on the network, once, and drops the reason', async () => {
    await signInWithMocks();
    const { history } = await renderApp({ path: '/comptes?echec=refus' });

    expect(
      await within(toasts()).findByText('Connexion annulée : le réseau n’a pas autorisé Fanal.'),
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
