import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { InvitationSummary } from './InvitationSummary';

describe('InvitationSummary', () => {
  it('renders nothing without props', () => {
    const { container } = render(<InvitationSummary />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sums up the invitation of Léa, as the Invitation mockup', async () => {
    const { container } = render(
      <InvitationSummary
        workspaceName="Maison Lumen"
        invitedBy="Camille Roux"
        role="editor"
        requiresReview
      />,
    );

    expect(container).toHaveTextContent(
      'MLMaison LumenInvitation de Camille RouxRôle :RédacteurVous écrivez et programmez des publications. Un administrateur les relit avant leur envoi.',
    );
    expect(screen.getByText('ML')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('term')).toHaveTextContent('Rôle :');
    expect(screen.getByRole('definition')).toHaveTextContent('Rédacteur');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out who invites once their account is gone', () => {
    render(<InvitationSummary workspaceName="Maison Lumen" invitedBy={null} role="viewer" />);

    expect(screen.queryByText(/Invitation de/u)).toBeNull();
    expect(
      screen.getByText('Vous consultez le calendrier et les statistiques, sans rien modifier.'),
    ).toBeInTheDocument();
  });

  it('leaves out the role when it is unknown, and the workspace when it has no name', () => {
    const { container, rerender } = render(
      <InvitationSummary workspaceName="Maison Lumen" role="owner" />,
    );
    expect(screen.queryByRole('term')).toBeNull();
    expect(container).toHaveTextContent('Maison Lumen');

    rerender(<InvitationSummary workspaceName="  " invitedBy="Camille Roux" role="admin" />);
    expect(screen.queryByText('ML')).toBeNull();
    expect(screen.queryByText(/Invitation de/u)).toBeNull();
    expect(screen.getByRole('definition')).toHaveTextContent('Administrateur');
  });
});
