import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { InvitationLoadError } from './InvitationLoadError';

describe('InvitationLoadError', () => {
  it('tells that the link still works, as the Invitation mockup', async () => {
    const { container } = render(<InvitationLoadError />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Impossible d’ouvrir l’invitation' }),
    ).not.toHaveFocus();
    expect(
      screen.getByText(
        'Fanal ne répond pas pour le moment. Votre lien reste valable : réessayez dans un instant.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).not.toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('reads the invitation again on « Réessayer », and stays harmless without onRetry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<InvitationLoadError onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<InvitationLoadError />);
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('keeps « Réessayer » busy while it reads, and focuses its title when asked', () => {
    render(<InvitationLoadError isRetrying autoFocus />);

    expect(screen.getByRole('button', { name: 'Réessayer' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});
