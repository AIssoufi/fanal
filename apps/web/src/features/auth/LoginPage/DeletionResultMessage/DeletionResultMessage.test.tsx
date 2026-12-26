import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { DeletionResultMessage } from './DeletionResultMessage';

describe('DeletionResultMessage', () => {
  it('tells that the account is deleted and its sessions closed, and takes the focus', async () => {
    const { container } = render(<DeletionResultMessage />);

    const message = screen.getByRole('status');
    expect(message).toHaveTextContent(
      'Compte suppriméVos sessions sont fermées sur tous vos appareils.',
    );
    expect(message).toHaveFocus();
    expect(message).toHaveAttribute('tabindex', '-1');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves the focus where the user moved it when the page renders again', () => {
    const page = (
      <>
        <DeletionResultMessage />
        <button type="button">Se connecter</button>
      </>
    );
    const { rerender } = render(page);
    screen.getByRole('button', { name: 'Se connecter' }).focus();

    rerender(page);

    expect(screen.getByRole('button', { name: 'Se connecter' })).toHaveFocus();
  });
});
