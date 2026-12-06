import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { mockAccountOn } from '../../../../test/accounts';
import { renderWithRouter } from '../../../../test/router';
import { AccountsCard } from './AccountsCard';

/** Accounts screen, with the Reconnect dialog of the TikTok account of the mocks open. */
const TIKTOK_RECONNECT_PATH = `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}`;

/** Thursday 3 December 2026, 08:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

describe('AccountsCard', () => {
  it('tells the account to reconnect of the mockup, and the others up to date', async () => {
    const { container } = await renderWithRouter({
      ui: <AccountsCard accounts={MOCK_ACCOUNTS} now={NOW} canReconnect />,
    });

    expect(screen.getByRole('heading', { level: 2, name: 'Comptes' })).toBeInTheDocument();
    expect(
      screen.getByText(/^La connexion au compte TikTok lumen\.atelier expire dans 5 jours\./u),
    ).toHaveTextContent(
      'La connexion au compte TikTok lumen.atelier expire dans 5 jours. Reconnecter',
    );
    expect(screen.getByRole('link', { name: 'Reconnecter' })).toHaveAttribute(
      'href',
      TIKTOK_RECONNECT_PATH,
    );
    expect(screen.getByText('4 autres comptes connectés.')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives no « Reconnecter » to a member who may not reconnect', async () => {
    await renderWithRouter({ ui: <AccountsCard accounts={MOCK_ACCOUNTS} now={NOW} /> });

    expect(screen.getByText(/expire dans 5 jours\.$/u)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Reconnecter' })).toBeNull();
  });

  it('counts every account when none asks to be reconnected', async () => {
    await renderWithRouter({
      ui: <AccountsCard accounts={[mockAccountOn('facebook'), mockAccountOn('x')]} now={NOW} />,
    });

    expect(screen.getByText('2 comptes connectés.')).toBeInTheDocument();
  });

  it('says that no account is connected without accounts', async () => {
    await renderWithRouter({ ui: <AccountsCard /> });

    expect(screen.getByText('Aucun compte connecté.')).toBeInTheDocument();
  });
  it('takes the class it is given', async () => {
    await renderWithRouter({ ui: <AccountsCard accounts={MOCK_ACCOUNTS} className="desktop" /> });

    expect(screen.getByRole('heading', { name: 'Comptes' }).closest('section')).toHaveClass(
      'desktop',
    );
  });
});
