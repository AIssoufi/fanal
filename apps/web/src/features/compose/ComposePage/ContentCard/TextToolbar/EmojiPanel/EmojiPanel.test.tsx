import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { EmojiPanel } from './EmojiPanel';

describe('EmojiPanel', () => {
  it('shows the twelve frequent emojis of the mockup without props', async () => {
    render(<EmojiPanel />);

    const panel = screen.getByRole('group', { name: 'Emojis' });
    expect(within(panel).getByText('Emojis fréquents · cliquez pour insérer')).toBeInTheDocument();
    const emojis = within(panel).getAllByRole('button');
    expect(emojis).toHaveLength(12);
    expect(emojis[0]).toHaveAccessibleName('étincelles');
    expect(emojis[0]).toHaveAttribute('title', 'étincelles');
    expect(emojis[0]).toHaveTextContent('✨');
    expect(await findAxeViolations(panel)).toEqual([]);
  });

  it('inserts the emoji clicked', async () => {
    const onInsert = vi.fn();
    render(<EmojiPanel onInsert={onInsert} />);

    await userEvent.click(screen.getByRole('button', { name: 'soleil' }));

    expect(onInsert).toHaveBeenCalledWith('☀️');
  });

  it('closes on Escape, and on that key only', async () => {
    const onClose = vi.fn();
    render(<EmojiPanel onClose={onClose} />);
    screen.getByRole('button', { name: 'cœur' }).focus();

    await userEvent.keyboard('{Enter}');
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
