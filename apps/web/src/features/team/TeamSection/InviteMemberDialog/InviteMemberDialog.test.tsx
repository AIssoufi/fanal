import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { server } from '../../../../mocks/server';
import { DEMO_INVITATION, DEMO_VIEWER_INVITATION } from '../../../../mocks/team/constants';
import { mockTeamState } from '../../../../mocks/team/state';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { createQueryWrapper } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import { InviteMemberDialog } from './InviteMemberDialog';

/**
 * Renders the open dialog of Maison Lumen, signed in as its admin.
 *
 * @returns The close callback.
 */
function renderDialog() {
  openTestSession();
  const onClose = vi.fn();
  render(<InviteMemberDialog open workspaceName="Maison Lumen" onClose={onClose} />, {
    wrapper: createQueryWrapper(),
  });
  return onClose;
}

describe('InviteMemberDialog', () => {
  it('opens on the form, under the name of the workspace', async () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Inviter un membre' });
    expect(dialog).toHaveAccessibleDescription('Espace de travail Maison Lumen');
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Envoyer l’invitation' })).toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('refuses an empty address, and focuses it', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Envoyer l’invitation' }));

    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(email).toHaveAccessibleDescription(
      'Saisissez une adresse e-mail complète, par exemple lea@maisonlumen.fr.',
    );
    expect(email).toHaveFocus();
    expect(mockTeamState.invitations.map(({ token }) => token)).toEqual([
      DEMO_INVITATION.token,
      DEMO_VIEWER_INVITATION.token,
    ]);
  });

  it('sends Léa an invitation, then invites someone else', async () => {
    renderDialog();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Adresse e-mail' }),
      'lea@maisonlumen.fr',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer l’invitation' }));

    expect(await screen.findByRole('dialog', { name: 'C’est envoyé' })).toBeInTheDocument();
    expect(screen.getByText('Invitation envoyée à lea@maisonlumen.fr')).toHaveFocus();
    expect(screen.getByText(/^Rôle rédacteur\./)).toBeInTheDocument();
    expect(mockTeamState.invitations).toMatchObject([
      { email: DEMO_VIEWER_INVITATION.email },
      { email: 'lea@maisonlumen.fr', role: 'editor', requiresReview: true },
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'Inviter quelqu’un d’autre' }));

    expect(screen.getByRole('dialog', { name: 'Inviter un membre' })).toBeInTheDocument();
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(email).toHaveValue('');
    expect(email).toHaveFocus();
  });

  it('closes with "Terminer" once sent', async () => {
    const onClose = renderDialog();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Adresse e-mail' }),
      'lea@maisonlumen.fr{Enter}',
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Terminer' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes with "Annuler" without sending', async () => {
    const onClose = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(mockTeamState.invitations.map(({ token }) => token)).toEqual([
      DEMO_INVITATION.token,
      DEMO_VIEWER_INVITATION.token,
    ]);
  });

  it('waits for the API before another sending', async () => {
    renderDialog();
    let release: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/invitations'), async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return undefined;
      }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Adresse e-mail' }),
      'lea@maisonlumen.fr',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Envoyer l’invitation' }));

    expect(screen.getByRole('button', { name: 'Envoyer l’invitation' })).toBeDisabled();
    release();
    expect(await screen.findByRole('button', { name: 'Terminer' })).toBeInTheDocument();
  });

  it('tells a failure in the dialog', async () => {
    renderDialog();
    server.use(http.post(apiUrl('/invitations'), () => HttpResponse.json({}, { status: 503 })));

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Adresse e-mail' }),
      'lea@maisonlumen.fr{Enter}',
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
      );
    });
  });

  it('stays closed without props', () => {
    render(<InviteMemberDialog />, { wrapper: createQueryWrapper() });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
