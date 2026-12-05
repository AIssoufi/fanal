import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { renderWithRouter } from '../../../../../test/router';
import { InvitationRefusalBox } from './InvitationRefusalBox';

describe('InvitationRefusalBox', () => {
  it('renders nothing without props', async () => {
    const { container } = await renderWithRouter({ ui: <InvitationRefusalBox /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('leads a member already to the sign-in, as the Invitation mockup', async () => {
    const { container } = await renderWithRouter({
      ui: <InvitationRefusalBox refusal="already-member" invitedBy="Camille Roux" />,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Vous faites déjà partie de cet espace de travail. Connectez-vous pour y accéder.Aller à la connexion',
    );
    expect(screen.getByRole('link', { name: 'Aller à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells an account of another workspace whom to ask', async () => {
    await renderWithRouter({
      ui: <InvitationRefusalBox refusal="member-elsewhere" invitedBy="Camille Roux" />,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Votre compte travaille déjà dans un autre espace de travail.Fanal ne permet qu’un espace par compte. Demandez à Camille Roux d’inviter une autre adresse.',
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('asks for another address once the admin who invites is gone', async () => {
    await renderWithRouter({
      ui: <InvitationRefusalBox refusal="member-elsewhere" invitedBy={null} />,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Demandez une invitation pour une autre adresse.',
    );
  });
});
