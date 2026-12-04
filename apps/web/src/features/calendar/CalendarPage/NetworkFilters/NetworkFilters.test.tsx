import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { NetworkFilters } from './NetworkFilters';

describe('NetworkFilters', () => {
  it('shows every network by default', async () => {
    const { container } = render(<NetworkFilters />);

    const group = screen.getByRole('group', { name: 'Réseaux' });
    const filters = screen.getAllByRole('button');
    expect(filters.map((filter) => filter.textContent)).toEqual([
      'fFacebook',
      'inLinkedIn',
      'YTYouTube',
      'TTTikTok',
      'XX',
    ]);
    expect(filters.every((filter) => filter.getAttribute('aria-pressed') === 'true')).toBe(true);
    expect(group).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('unpresses the hidden networks', () => {
    render(<NetworkFilters hidden={new Set(['x', 'tiktok'])} />);

    expect(screen.getByRole('button', { name: 'X' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'TikTok' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('tells the network of the filter pressed', async () => {
    const onToggle = vi.fn();
    render(<NetworkFilters onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('button', { name: 'LinkedIn' }));

    expect(onToggle).toHaveBeenCalledExactlyOnceWith('linkedin');
  });
});
