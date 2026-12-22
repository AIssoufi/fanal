import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { ConnectAccountDialog, type ConnectAccountDialogProps } from './ConnectAccountDialog';

/**
 * Renders the dialog of Maison Lumen, open.
 *
 * @param props Props that change.
 * @returns The callbacks, and the router.
 */
async function renderDialog(props: ConnectAccountDialogProps = {}) {
  const onConnect = vi.fn();
  const onClose = vi.fn();
  const view = await renderWithRouter({
    ui: (
      <ConnectAccountDialog
        open
        workspaceName="Maison Lumen"
        onConnect={onConnect}
        onClose={onClose}
        {...props}
      />
    ),
  });
  return { onConnect, onClose, ...view };
}

/** Dialog whose connection starts when the user goes on to the network, and never ends. */
function ConnectingDialog() {
  const [isConnecting, setIsConnecting] = useState(false);
  return (
    <ConnectAccountDialog
      open
      isConnecting={isConnecting}
      onConnect={() => {
        setIsConnecting(true);
      }}
    />
  );
}

describe('ConnectAccountDialog', () => {
  it('opens on the choice of the network, then goes on to LinkedIn', async () => {
    const { onConnect } = await renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Connecter un compte' });
    expect(screen.getByText('ÉTAPE 1 SUR 2')).toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Continuer' });
    expect(next).toBeDisabled();
    expect(await findAxeViolations(dialog)).toEqual([]);

    await userEvent.click(
      screen.getByRole('button', { name: 'LinkedIn Page entreprise ou profil' }),
    );
    expect(next).toBeEnabled();
    await userEvent.click(next);

    expect(screen.getByRole('dialog', { name: 'Autoriser Fanal' })).toBeInTheDocument();
    expect(screen.getByText('ÉTAPE 2 SUR 2')).toBeInTheDocument();
    expect(screen.getByText(/^La connexion à LinkedIn est simulée/u)).toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Connecter le compte' }));

    expect(onConnect).toHaveBeenCalledExactlyOnceWith('linkedin');
  });

  it('goes back to the choice, the network still picked', async () => {
    await renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'X Compte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }));

    expect(screen.getByRole('dialog', { name: 'Connecter un compte' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'X Compte' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
  });

  it('changes the network picked', async () => {
    const { onConnect } = await renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'X Compte' }));
    await userEvent.click(screen.getByRole('button', { name: 'TikTok Compte professionnel' }));

    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Connecter le compte' }));

    expect(onConnect).toHaveBeenCalledExactlyOnceWith('tiktok');
  });

  it('waits while the connection is on its way', async () => {
    await renderWithRouter({ ui: <ConnectingDialog /> });
    await userEvent.click(screen.getByRole('button', { name: 'Facebook Page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    const goOn = screen.getByRole('button', { name: 'Connecter le compte' });
    expect(goOn).toBeEnabled();

    await userEvent.click(goOn);

    expect(goOn).toBeDisabled();
    expect(goOn).toHaveAccessibleName('Connecter le compte');
  });

  it('closes on « Annuler »', async () => {
    const { onClose, onConnect } = await renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConnect).not.toHaveBeenCalled();
  });

  it('tells the account connected, and offers to write a post', async () => {
    const { onClose } = await renderDialog({ isDone: true, connectedNetwork: 'youtube' });

    const dialog = screen.getByRole('dialog', { name: 'C’est fait' });
    expect(screen.getByText('TERMINÉ')).toBeInTheDocument();
    expect(screen.getByText('Compte YouTube connecté')).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Créer une publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(await findAxeViolations(dialog)).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Retour aux comptes' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('tells an account added without its network', async () => {
    await renderDialog({ isDone: true });

    expect(screen.getByText('Compte connecté')).toBeInTheDocument();
  });

  it('shows nothing while closed', async () => {
    await renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders closed without props', async () => {
    await renderWithRouter({ ui: <ConnectAccountDialog /> });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
