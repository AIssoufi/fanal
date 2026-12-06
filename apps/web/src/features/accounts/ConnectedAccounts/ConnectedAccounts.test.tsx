import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { openTestSession } from '../../../test/session';
import { ConnectedAccounts, type ConnectedAccountsProps } from './ConnectedAccounts';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris, as the Accounts mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

/**
 * Renders the section, which waits for the accounts.
 *
 * @param props Props of the section.
 * @returns The render result.
 */
async function renderSection(props: ConnectedAccountsProps = {}) {
  const view = await renderWithRouter({
    ui: (
      <Suspense fallback={null}>
        <ConnectedAccounts {...props} />
      </Suspense>
    ),
  });
  await screen.findByRole('heading', { level: 2, name: 'Comptes connectés' });
  return view;
}

describe('ConnectedAccounts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists the accounts of the Accounts mockup, with the activity of the month', async () => {
    const { container } = await renderSection();

    const section = screen.getByRole('region', { name: 'Comptes connectés' });
    expect(within(section).getByText('5 comptes, 1 à reconnecter')).toBeInTheDocument();
    const tiktok = within(section).getByRole('article', { name: 'lumen.atelier' });
    expect(within(tiktok).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    expect(within(section).getAllByText('Connecté')).toHaveLength(4);
    const cards = within(section).getAllByRole('article');
    expect(cards.map((card) => within(card).getByText(/ · /u).textContent)).toEqual([
      'Facebook · @maisonlumen',
      'LinkedIn · Page entreprise',
      'YouTube · @lumenatelier',
      'TikTok · @lumen.atelier',
      'X · @maisonlumen',
    ]);
    expect(within(section).getAllByText('Publiées en déc.')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /^Ajouter un compte /u })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reconnecter' })).not.toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells the accounts all up to date once the end is more than a week away', async () => {
    vi.setSystemTime(new Date('2026-11-30T07:00:00Z'));
    // The session of the test follows the clock, so that its access token is still valid.
    openTestSession();

    await renderSection();

    expect(screen.getByText('5 comptes connectés')).toBeInTheDocument();
    expect(screen.getAllByText('Connecté')).toHaveLength(5);
    expect(screen.getAllByText('Publiées en nov.')).toHaveLength(5);
  });

  it('counts the days left in the time zone of the user', async () => {
    vi.setSystemTime(new Date('2026-12-07T23:30:00Z'));
    // The session of the test follows the clock, so that its access token is still valid.
    openTestSession();

    await renderSection();

    expect(screen.getByText('La connexion expire aujourd’hui')).toBeInTheDocument();
  });

  it('lets an admin reconnect the account that expires', async () => {
    const onReconnect = vi.fn();
    await renderSection({ canConnect: true, onReconnect });

    const [reconnect, ...others] = screen.getAllByRole('button', { name: 'Reconnecter' });
    await userEvent.click(reconnect ?? document.body);

    expect(others).toEqual([]);
    expect(onReconnect).toHaveBeenCalledExactlyOnceWith(
      MOCK_ACCOUNTS.find(({ network }) => network === 'tiktok'),
    );
  });

  it('ends the grid with « Ajouter un compte » for an admin', async () => {
    const onConnect = vi.fn();
    await renderSection({ canConnect: true, onConnect });

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(MOCK_ACCOUNTS.length + 1);
    const tile = within(items.at(-1) ?? document.body).getByRole('button', {
      name: /^Ajouter un compte /u,
    });
    await userEvent.click(tile);

    expect(onConnect).toHaveBeenCalledOnce();
  });

  it('counts the accounts to reconnect', async () => {
    server.use(
      http.get(apiUrl('/accounts'), () =>
        HttpResponse.json({
          items: MOCK_ACCOUNTS.map((account, index) => ({
            ...account,
            status: index === 0 ? 'expired' : 'connected',
            expires_at: null,
          })),
        }),
      ),
    );

    await renderSection();

    expect(screen.getByText('5 comptes, 1 à reconnecter')).toBeInTheDocument();
    expect(screen.getAllByText('Connexion expirée')).toHaveLength(1);
  });

  it('tells a workspace without accounts, and still offers to add one', async () => {
    server.use(http.get(apiUrl('/accounts'), () => HttpResponse.json({ items: [] })));

    await renderSection({ canConnect: true });

    expect(screen.getByText('Aucun compte connecté')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });
});
