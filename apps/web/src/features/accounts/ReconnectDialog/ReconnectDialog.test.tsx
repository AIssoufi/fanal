import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { AccountResponse } from '../../../api/types';
import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../test/axe';
import { ReconnectDialog, type ReconnectDialogProps } from './ReconnectDialog';
import * as styles from './ReconnectDialog.css';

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

/** Sentence of the Reconnect mockup under « Publications concernées ». */
const AFFECTED =
  '2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire.';

/**
 * Renders the dialog of the TikTok account, open, 5 days before its end.
 *
 * @param props Props that change.
 * @returns The callbacks.
 */
function renderDialog(props: ReconnectDialogProps = {}) {
  const onReconnect = vi.fn();
  const onClose = vi.fn();
  render(
    <ReconnectDialog
      open
      account={TIKTOK}
      connectionState={{ kind: 'expiring', days: 5 }}
      affectedPosts={AFFECTED}
      onReconnect={onReconnect}
      onClose={onClose}
      {...props}
    />,
  );
  return { onReconnect, onClose };
}

describe('ReconnectDialog', () => {
  it('shows the account, its end and the posts it would stop, as the Reconnect mockup', async () => {
    const { onReconnect } = renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Reconnecter TikTok' });
    expect(within(dialog).getByText('lumen.atelier')).toBeInTheDocument();
    expect(within(dialog).getByText('TikTok · @lumen.atelier')).toBeInTheDocument();
    expect(within(dialog).getByText('Expire dans 5 jours')).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'La connexion à TikTok est simulée : rien n’est envoyé au réseau et aucun mot de passe n’est demandé. Sans renouvellement, la connexion s’arrêtera dans 5 jours.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Publications concernées')).toBeInTheDocument();
    expect(within(dialog).getByText(AFFECTED)).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Vos publications et vos statistiques sont conservées. Rien n’est supprimé.',
      ),
    ).toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Renouveler la connexion' }));

    expect(onReconnect).toHaveBeenCalledOnce();
  });

  it('closes with « Plus tard »', async () => {
    const { onClose, onReconnect } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onReconnect).not.toHaveBeenCalled();
  });

  it('shows no box without posts affected', () => {
    renderDialog({ affectedPosts: undefined });

    expect(screen.queryByText('Publications concernées')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Vos publications et vos statistiques sont conservées. Rien n’est supprimé.',
      ),
    ).toBeInTheDocument();
  });

  it('tells an account that already expired', () => {
    renderDialog({ connectionState: { kind: 'expired' } });

    expect(screen.getByText('Connexion expirée')).toBeInTheDocument();
    expect(
      screen.getByText(/La connexion s’est arrêtée : Fanal ne publie plus sur ce compte\.$/u),
    ).toBeInTheDocument();
  });

  it('reads the state from the account without one', () => {
    renderDialog({
      connectionState: undefined,
      account: { ...TIKTOK, status: 'expired' },
    });

    expect(screen.getByText('Connexion expirée')).toBeInTheDocument();
  });

  it('waits while the reconnection goes to the network', () => {
    renderDialog({ isReconnecting: true });

    expect(screen.getByRole('button', { name: 'Renouveler la connexion' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Plus tard' })).toBeEnabled();
  });

  it('tells the account renewed, with the focus on the renewal', async () => {
    const { onClose } = renderDialog({ isDone: true });

    const dialog = screen.getByRole('dialog', { name: 'Compte reconnecté' });
    expect(within(dialog).getByText('Connecté')).toBeInTheDocument();
    const renewed = within(dialog).getByText(
      'Connexion renouvelée. Les publications programmées sur ce compte partiront normalement.',
    );
    expect(renewed).toHaveClass(styles.renewed);
    expect(renewed).toHaveFocus();
    expect(within(dialog).queryByText('Publications concernées')).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Plus tard' })).not.toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Retour aux comptes' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('names the account without a known network', () => {
    renderDialog({
      account: { ...TIKTOK, network: 'myspace' } as unknown as AccountResponse,
    });

    expect(screen.getByRole('dialog', { name: 'Reconnecter le compte' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Renouveler la connexion' })).toBeInTheDocument();
    expect(screen.getByText(/^La connexion est simulée/u)).toBeInTheDocument();
  });

  it('stays closed, and does not throw without props', () => {
    render(<ReconnectDialog />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens without an account, and still lets the user go on', async () => {
    const onReconnect = vi.fn();
    render(<ReconnectDialog open onReconnect={onReconnect} />);

    expect(screen.getByRole('dialog', { name: 'Reconnecter le compte' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Renouveler la connexion' }));
    expect(onReconnect).toHaveBeenCalledOnce();
  });
});
