import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { TextToolbar } from './TextToolbar';

describe('TextToolbar', () => {
  it('renders its buttons without props, the formatting disabled', async () => {
    const { container } = render(<TextToolbar />);

    for (const name of ['Gras', 'Italique', 'Souligné']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Insérer un lien' })).toBeEnabled();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('inserts an emoji, then closes its panel', async () => {
    const onInsert = vi.fn();
    render(<TextToolbar onInsert={onInsert} />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'ampoule' }));

    expect(onInsert).toHaveBeenCalledWith('💡');
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
  });

  it('inserts a link typed in its panel', async () => {
    const onInsert = vi.fn();
    render(<TextToolbar onInsert={onInsert} />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    await userEvent.keyboard('https://maisonlumen.fr{Enter}');

    expect(onInsert).toHaveBeenCalledWith('https://maisonlumen.fr');
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
  });

  it('shows one panel at a time, and closes it with its button', async () => {
    render(<TextToolbar />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
    expect(screen.getByRole('form', { name: 'Insérer un lien' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
  });

  it('gives the focus back to the button of a panel closed by Escape or "Annuler"', async () => {
    render(<TextToolbar />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await userEvent.click(screen.getByRole('button', { name: 'feu' }));
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    screen.getByRole('button', { name: 'feu' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Insérer un lien' })).toHaveFocus();
  });
});
