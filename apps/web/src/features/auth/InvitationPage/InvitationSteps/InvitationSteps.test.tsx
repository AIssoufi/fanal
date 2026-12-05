import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { DEMO_INVITATION } from '../../../../mocks/team/constants';
import { createDemoInvitation } from '../../../../mocks/team/invitations';
import { mockTeamState } from '../../../../mocks/team/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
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

  it('shows its skeleton while the API reads the invitation', async () => {
    server.use(
      http.get(apiUrl('/invitations/{token}'), () => new Promise<Response>(() => undefined)),
    );
    await renderWithRouter({
      ui: <InvitationSteps token={DEMO_INVITATION.token} />,
      path: '/invitation',
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Lecture de l’invitation…');
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it.each([
    ['cannot be reached', () => HttpResponse.error()],
    ['fails', () => HttpResponse.json({ status: 500 }, { status: 500 })],
  ])('offers to read again when the API %s, then focuses the form', async (_case, answer) => {
    const user = userEvent.setup();
    server.use(http.get(apiUrl('/invitations/{token}'), answer));
    await renderWithRouter({
      ui: <InvitationSteps token={DEMO_INVITATION.token} />,
      path: '/invitation',
    });
    const title = await screen.findByRole('heading', {
      level: 1,
      name: 'Impossible d’ouvrir l’invitation',
    });
    expect(title).not.toHaveFocus();
    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rejoindre Maison Lumen' }),
    ).toHaveFocus();
  });

  it('keeps « Réessayer » busy while it reads, then tells a link that died meanwhile', async () => {
    const user = userEvent.setup();
    server.use(http.get(apiUrl('/invitations/{token}'), () => HttpResponse.error()));
    await renderWithRouter({
      ui: <InvitationSteps token={DEMO_INVITATION.token} />,
      path: '/invitation',
    });
    const button = await screen.findByRole('button', { name: 'Réessayer' });
    let release: (() => void) | undefined;
    server.use(
      http.get(
        apiUrl('/invitations/{token}'),
        () =>
          new Promise<Response>((resolve) => {
            release = () => {
              resolve(
                HttpResponse.json(
                  { type: 'https://fanal.issoufi.fr/problems/invitation-not-found', status: 404 },
                  { status: 404 },
                ),
              );
            };
          }),
      ),
    );

    await user.click(button);

    expect(await screen.findByRole('button', { name: 'Réessayer' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('status')).toBeNull();
    release?.();
    expect(await screen.findByRole('heading', { level: 1, name: DEAD_LINK_TITLE })).toHaveFocus();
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
    await user.click(screen.getByRole('button', { name: 'Se connecter et rejoindre' }));

    expect(
      await screen.findByText(
        'Mot de passe incorrect. Vérifiez-le ou choisissez « Mot de passe oublié ? ».',
      ),
    ).toBeVisible();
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
