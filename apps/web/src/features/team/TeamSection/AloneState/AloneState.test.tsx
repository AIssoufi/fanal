import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { AloneState } from './AloneState';

describe('AloneState', () => {
  it('invites the admin to bring the team, as in the mockup', async () => {
    const onInvite = vi.fn();
    const { container } = render(<AloneState onInvite={onInvite} />);

    expect(screen.getByText('Vous êtes seul dans l’équipe')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Invitez les personnes qui écrivent ou valident les publications avec vous.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Inviter un membre' }));

    expect(onInvite).toHaveBeenCalledTimes(1);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders its button without props, which does nothing', async () => {
    render(<AloneState />);

    await userEvent.click(screen.getByRole('button', { name: 'Inviter un membre' }));

    expect(screen.getByText('Vous êtes seul dans l’équipe')).toBeInTheDocument();
  });
});
