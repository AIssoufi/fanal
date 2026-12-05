import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { AccountResponse } from '../../../../api/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { AccountCard } from './AccountCard';
import * as styles from './AccountCard.css';

/**
 * Returns the LinkedIn page of Maison Lumen, of the Accounts mockup.
 *
 * @returns The account of the mocks.
 */
function findLinkedIn(): AccountResponse {
  const account = MOCK_ACCOUNTS.find(({ network }) => network === 'linkedin');
  if (!account) {
    throw new Error('The mocks have no LinkedIn account.');
  }
  return account;
}

/** LinkedIn page of Maison Lumen, of the Accounts mockup. */
const LINKEDIN = findLinkedIn();

/** State of an account that expires in 5 days, as TikTok in the Accounts mockup. */
const EXPIRING = { kind: 'expiring', days: 5 } as const;

describe('AccountCard', () => {
  it('shows the account, its status, its activity and its settings', async () => {
    const { container } = await renderWithRouter({
      ui: <AccountCard account={LINKEDIN} publishedLabel="Publiées en déc." canManage />,
    });

    const card = screen.getByRole('article', { name: 'Maison Lumen' });
    expect(
      within(card).getByRole('heading', { level: 3, name: 'Maison Lumen' }),
    ).toBeInTheDocument();
    expect(within(card).getByText('LinkedIn · Page entreprise')).toBeInTheDocument();
    expect(within(card).getByText('Connecté')).toBeInTheDocument();
    const terms = within(card)
      .getAllByRole('term')
      .map((term) => term.textContent);
    const values = within(card)
      .getAllByRole('definition')
      .map((value) => value.textContent);
    expect(terms).toEqual(['Publiées en déc.', 'Programmées']);
    expect(values).toEqual(['9', '5']);
    const settings = within(card).getByRole('link', { name: 'Paramètres' });
    expect(settings).toHaveAttribute('href', `/comptes/${LINKEDIN.id}`);
    expect(settings).toHaveAccessibleDescription('Maison Lumen');
    expect(card).toHaveClass(styles.card.connected);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells an account whose connection expired', async () => {
    await renderWithRouter({ ui: <AccountCard account={{ ...LINKEDIN, status: 'expired' }} /> });

    const card = screen.getByRole('article', { name: 'Maison Lumen' });
    expect(within(card).getByText('Connexion expirée')).toBeInTheDocument();
    expect(within(card).queryByText('Connecté')).not.toBeInTheDocument();
    expect(card).toHaveClass(styles.card.expired);
  });

  it('tells an account that expires soon, and lets an admin reconnect it', async () => {
    const onReconnect = vi.fn();
    const { container } = await renderWithRouter({
      ui: (
        <AccountCard
          account={LINKEDIN}
          connectionState={EXPIRING}
          canManage
          onReconnect={onReconnect}
        />
      ),
    });

    const card = screen.getByRole('article', { name: 'Maison Lumen' });
    expect(within(card).getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    expect(card).toHaveClass(styles.card.expired);
    const reconnect = within(card).getByRole('button', { name: 'Reconnecter' });
    expect(reconnect).toHaveAccessibleDescription('Maison Lumen');
    expect(within(card).getAllByRole('button').concat(within(card).getAllByRole('link'))).toEqual([
      reconnect,
      within(card).getByRole('link', { name: 'Paramètres' }),
    ]);
    await userEvent.click(reconnect);
    expect(onReconnect).toHaveBeenCalledExactlyOnceWith(LINKEDIN);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('lets an admin reconnect an expired account', async () => {
    await renderWithRouter({
      ui: <AccountCard account={{ ...LINKEDIN, status: 'expired' }} canManage />,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Reconnecter' }));
  });

  it('offers neither a reconnection nor the settings to a member who is not an admin', async () => {
    const { container } = await renderWithRouter({
      ui: <AccountCard account={LINKEDIN} connectionState={EXPIRING} />,
    });

    expect(screen.getByText('Connexion expire dans 5 jours')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reconnecter' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Paramètres' })).not.toBeInTheDocument();
    expect(container.querySelector(`.${styles.actions}`)).toBeNull();
  });

  it('offers no reconnection for an account connected', async () => {
    await renderWithRouter({
      ui: <AccountCard account={LINKEDIN} connectionState={{ kind: 'connected' }} canManage />,
    });

    expect(screen.queryByRole('button', { name: 'Reconnecter' })).not.toBeInTheDocument();
  });

  it('reads the state from the account without one, as once its token ended', async () => {
    await renderWithRouter({
      ui: <AccountCard account={{ ...LINKEDIN, expires_at: '2020-01-01T00:00:00Z' }} />,
    });

    expect(screen.getByText('Connexion expirée')).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveClass(styles.card.expired);
  });

  it('counts zero for an account without activity', async () => {
    await renderWithRouter({
      ui: <AccountCard account={{ ...LINKEDIN, published_this_month: 0, scheduled: 0 }} />,
    });

    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual(['0', '0']);
  });

  it('labels the count « Publiées en » without a month', async () => {
    await renderWithRouter({ ui: <AccountCard account={LINKEDIN} /> });

    expect(screen.getAllByRole('term')[0]).toHaveTextContent(/^Publiées en$/u);
  });

  it('shows the handle alone for an unknown network', async () => {
    // The API may answer a network that this version of the app does not know yet.
    const account = { ...LINKEDIN, network: 'myspace' } as unknown as AccountResponse;

    await renderWithRouter({ ui: <AccountCard account={account} /> });

    expect(screen.getByText('Page entreprise')).toBeInTheDocument();
    expect(screen.queryByText(/·/u)).not.toBeInTheDocument();
  });

  it('renders nothing without an account', async () => {
    await renderWithRouter({ ui: <AccountCard /> });

    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
