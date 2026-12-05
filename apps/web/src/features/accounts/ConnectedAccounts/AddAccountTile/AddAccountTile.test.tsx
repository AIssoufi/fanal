import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { AddAccountTile } from './AddAccountTile';

describe('AddAccountTile', () => {
  it('offers to add an account of the five networks', async () => {
    const onClick = vi.fn();
    const { container } = render(<AddAccountTile onClick={onClick} />);

    const tile = screen.getByRole('button', {
      name: 'Ajouter un compte Facebook, LinkedIn, YouTube, TikTok ou X',
    });
    await userEvent.click(tile);

    expect(onClick).toHaveBeenCalledOnce();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('can be pressed without a callback', async () => {
    render(<AddAccountTile />);

    await userEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
