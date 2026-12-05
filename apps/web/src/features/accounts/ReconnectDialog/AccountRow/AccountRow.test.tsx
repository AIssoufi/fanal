import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../../../api/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import * as statusStyles from '../../ConnectionStatus/ConnectionStatus.css';
import { AccountRow } from './AccountRow';

/**
 * Returns the TikTok account of Maison Lumen, of the Reconnect mockup.
 *
 * @returns The account of the mocks.
 */
function findTikTok(): AccountResponse {
  const account = MOCK_ACCOUNTS.find(({ network }) => network === 'tiktok');
  if (!account) {
    throw new Error('The mocks have no TikTok account.');
  }
  return account;
}

/** TikTok account of Maison Lumen, of the Reconnect mockup. */
const TIKTOK = findTikTok();

describe('AccountRow', () => {
  it('shows the account and its end to come, as the Reconnect mockup', async () => {
    const { container } = render(
      <AccountRow account={TIKTOK} state={{ kind: 'expiring', days: 5 }} />,
    );

    expect(screen.getByText('lumen.atelier')).toBeInTheDocument();
    expect(screen.getByText('TikTok · @lumen.atelier')).toBeInTheDocument();
    expect(screen.getByText('Expire dans 5 jours')).toHaveClass(statusStyles.status.expired);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the account connected once renewed, as without a state', () => {
    render(<AccountRow account={TIKTOK} />);

    expect(screen.getByText('Connecté')).toHaveClass(statusStyles.status.connected);
  });

  it('tells an expired account', () => {
    render(<AccountRow account={TIKTOK} state={{ kind: 'expired' }} />);

    expect(screen.getByText('Connexion expirée')).toBeInTheDocument();
  });

  it('renders nothing without an account', () => {
    const { container } = render(<AccountRow />);

    expect(container).toBeEmptyDOMElement();
  });
});
