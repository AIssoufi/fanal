import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { mockAccountOn } from '../../../../test/accounts';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { ReconnectBanner } from './ReconnectBanner';

/** Accounts screen, with the Reconnect dialog of the TikTok account of the mocks open. */
const TIKTOK_RECONNECT_PATH = `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}`;

/** Thursday 3 December 2026, 08:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

describe('ReconnectBanner', () => {
  it('leads an admin to the accounts, with the alert of the tablet and of the phone', async () => {
    const { container } = await renderWithRouter({
      ui: <ReconnectBanner accounts={MOCK_ACCOUNTS} now={NOW} canReconnect />,
    });

    const link = screen.getByRole('link', {
      name: 'La connexion au compte TikTok lumen.atelier expire dans 5 jours. Reconnecter',
    });
    expect(link).toHaveAttribute('href', TIKTOK_RECONNECT_PATH);
    expect(within(link).getByText('TikTok : la connexion expire dans 5 jours.')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells a member without « Reconnecter » nor link', async () => {
    await renderWithRouter({ ui: <ReconnectBanner accounts={MOCK_ACCOUNTS} now={NOW} /> });

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText('Reconnecter')).toBeNull();
    expect(screen.getByText('TikTok : la connexion expire dans 5 jours.')).toBeInTheDocument();
  });

  it('renders nothing when no account asks to be reconnected, or without accounts', async () => {
    const { container } = await renderWithRouter({
      ui: <ReconnectBanner accounts={[mockAccountOn('facebook')]} now={NOW} canReconnect />,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('takes the class it is given', async () => {
    const { container } = await renderWithRouter({
      ui: <ReconnectBanner accounts={MOCK_ACCOUNTS} now={NOW} className="below-desktop" />,
    });

    expect(container.firstElementChild).toHaveClass('below-desktop');
  });

  it('renders nothing without props', async () => {
    const { container } = await renderWithRouter({ ui: <ReconnectBanner /> });

    expect(container).toBeEmptyDOMElement();
  });
});
