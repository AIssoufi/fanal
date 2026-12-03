import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { Network } from '../../constants/networks';
import { AccountChip } from './AccountChip';

describe('AccountChip', () => {
  it('renders nothing without a network', () => {
    const { container } = render(<AccountChip />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for an unknown network', () => {
    const { container } = render(<AccountChip network={'instagram' as Network} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('is a toggle button named by the account, unselected by default', () => {
    render(<AccountChip name="Maison Lumen" network="facebook" handle="@maisonlumen" />);

    const chip = screen.getByRole('button', { name: 'Maison Lumen Facebook · @maisonlumen' });
    expect(chip).toHaveAttribute('type', 'button');
    expect(chip).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows its selection', () => {
    render(<AccountChip name="Maison Lumen" network="x" handle="@maisonlumen" selected />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks for the opposite selection on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const onClick = vi.fn();
    const { rerender } = render(
      <AccountChip
        name="Lumen Atelier"
        network="youtube"
        onSelectedChange={onSelectedChange}
        onClick={onClick}
      />,
    );

    await user.click(screen.getByRole('button'));
    rerender(
      <AccountChip
        name="Lumen Atelier"
        network="youtube"
        selected
        onSelectedChange={onSelectedChange}
      />,
    );
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onSelectedChange.mock.calls).toEqual([[true], [false], [false]]);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does nothing and leaves the tab order when disabled', async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(
      <AccountChip
        name="Maison Lumen"
        network="facebook"
        disabled
        onSelectedChange={onSelectedChange}
      />,
    );

    await user.click(screen.getByRole('button'));
    await user.tab();

    expect(screen.getByRole('button')).not.toHaveFocus();
    expect(onSelectedChange).not.toHaveBeenCalled();
  });
});
