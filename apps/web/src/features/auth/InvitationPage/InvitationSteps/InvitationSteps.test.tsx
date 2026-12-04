import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { DEMO_INVITATION } from '../../../../mocks/team/constants';
import { createDemoInvitation } from '../../../../mocks/team/invitations';
import { mockTeamState } from '../../../../mocks/team/state';
import { renderWithRouter } from '../../../../test/router';
import { InvitationSteps } from './InvitationSteps';

/** Title of the link that no longer works. */
const DEAD_LINK_TITLE = 'Ce lien d’invitation ne fonctionne plus';

describe('InvitationSteps', () => {
  it('shows the form of the invitation once the API told it', async () => {
    await renderWithRouter({
      ui: <InvitationSteps token={DEMO_INVITATION.token} />,
      path: '/invitation',
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rejoindre Maison Lumen' }),
    ).toBeVisible();
  });

  it.each([
    ['without a token', undefined],
    ['for an unknown token', 'mock-invitation-unknown'],
  ])('tells a link that no longer works %s, without taking the focus', async (_case, token) => {
    await renderWithRouter({ ui: <InvitationSteps token={token} />, path: '/invitation' });

    const title = await screen.findByRole('heading', { level: 1, name: DEAD_LINK_TITLE });
    expect(title).not.toHaveFocus();
  });

  it('asks the address of an account for its password alone, and checks it', async () => {
    const user = userEvent.setup();
    const token = 'mock-invitation-camille';
    mockTeamState.invitations.push({
      ...createDemoInvitation(Date.now()),
      email: DEMO_ACCOUNT.email,
      token,
    });
    await renderWithRouter({ ui: <InvitationSteps token={token} />, path: '/invitation' });

    await user.type(await screen.findByLabelText('Mot de passe'), 'court');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByText('Mot de passe incorrect.')).toBeVisible();
  });

  it('replaces the form when the link dies before the sending, and focuses the title', async () => {
    const user = userEvent.setup();
    await renderWithRouter({
      ui: <InvitationSteps token={DEMO_INVITATION.token} />,
      path: '/invitation',
    });
    await user.type(await screen.findByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    await user.click(screen.getByRole('checkbox'));
    mockTeamState.invitations = [];

    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByRole('heading', { level: 1, name: DEAD_LINK_TITLE })).toHaveFocus();
  });
});
