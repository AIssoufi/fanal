import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MediaResponse } from '../../../../../api/types';
import { findAxeViolations } from '../../../../../test/axe';
import { MediaOption } from './MediaOption';
import { badgeRecipe, optionRecipe } from './MediaOption.css';

/** Photo of the tests. */
const LAMP: MediaResponse = {
  id: 'lamp',
  name: 'Suspension Opaline',
  kind: 'image',
  mime_type: 'image/jpeg',
  size: 1024,
  alt_text: null,
  url: 'https://example.test/lamp.jpg',
  created_at: '2026-12-02T09:00:00Z',
};

describe('MediaOption', () => {
  it('renders nothing without a media', () => {
    const { container } = render(<MediaOption />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a media not chosen, named by its name and its kind', async () => {
    const { container } = render(<MediaOption media={LAMP} meta="Photo · 2 déc." />);

    const option = screen.getByRole('button', { name: 'Suspension Opaline Photo · 2 déc.' });
    expect(option).toHaveAttribute('aria-pressed', 'false');
    expect(option).toHaveClass(optionRecipe({ selected: false }));
    expect(container.querySelector('img')).toHaveAttribute('src', LAMP.url);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the rank of a chosen media', () => {
    const { container } = render(<MediaOption media={LAMP} rank={2} />);

    const option = screen.getByRole('button', { name: 'Suspension Opaline' });
    expect(option).toHaveAttribute('aria-pressed', 'true');
    expect(option).toHaveClass(optionRecipe({ selected: true }));
    const badge = container.querySelector('[aria-hidden="true"]:not(img)');
    expect(badge).toHaveTextContent('2');
    expect(badge).toHaveClass(badgeRecipe({ selected: true }));
  });

  it.each([[0], [-1]])('takes the rank %i as not chosen', (rank) => {
    render(<MediaOption media={LAMP} rank={rank} />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onToggle when pressed, and not once disabled', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const { rerender } = render(<MediaOption media={LAMP} onToggle={onToggle} />);

    await user.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(<MediaOption media={LAMP} onToggle={onToggle} disabled />);
    await user.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
