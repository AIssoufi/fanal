import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { ThreadMessageField } from './ThreadMessageField';

/**
 * Renders the field inside a list, as the dialog does.
 *
 * @param field The field.
 * @returns The result of the render.
 */
function renderInList(field: React.ReactElement) {
  return render(<ol>{field}</ol>);
}

describe('ThreadMessageField', () => {
  it('renders the text of the post without props, which neither moves nor goes', async () => {
    const { container } = renderInList(<ThreadMessageField />);

    expect(screen.getByRole('textbox', { name: 'Message principal' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Monter\u00a0: Message principal' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Descendre\u00a0: Message principal' }),
    ).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Retirer/u })).toBeNull();
    expect(screen.getByText('0 / 280')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('moves, removes and changes a reply', async () => {
    const onTextChange = vi.fn();
    const onRemove = vi.fn();
    const onMoveUp = vi.fn();
    const onMoveDown = vi.fn();
    renderInList(
      <ThreadMessageField
        index={1}
        total={3}
        text="Suite"
        onTextChange={onTextChange}
        onRemove={onRemove}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Monter\u00a0: Réponse 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Descendre\u00a0: Réponse 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Retirer\u00a0: Réponse 1' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Réponse 1' }), '!');

    expect([onMoveUp, onMoveDown, onRemove].map((spy) => spy.mock.calls.length)).toEqual([1, 1, 1]);
    expect(onTextChange).toHaveBeenCalledWith('Suite!');
  });

  it('cannot move the last message down', () => {
    renderInList(<ThreadMessageField index={2} total={3} />);

    expect(screen.getByRole('button', { name: 'Monter\u00a0: Réponse 2' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Descendre\u00a0: Réponse 2' })).toBeDisabled();
  });

  it('counts the signature of the X accounts in the text of the post, not in a reply', () => {
    const signatures = { x: ['Lumen'] };
    const { rerender } = renderInList(
      <ThreadMessageField index={0} total={2} text="Live" signatures={signatures} />,
    );
    expect(screen.getByText('11 / 280')).toBeInTheDocument();

    rerender(
      <ol>
        <ThreadMessageField index={1} total={2} text="Live" signatures={signatures} />
      </ol>,
    );
    expect(screen.getByText('4 / 280')).toBeInTheDocument();
  });

  it('marks a message too long for X, from one character past its limit', () => {
    const { rerender } = renderInList(<ThreadMessageField text={'a'.repeat(280)} />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');

    rerender(
      <ol>
        <ThreadMessageField text={'a'.repeat(281)} />
      </ol>,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('281 / 280')).toBeInTheDocument();
  });

  it('gives its ids to the text area and the move buttons', () => {
    renderInList(
      <ThreadMessageField index={1} total={2} textId="texte" moveUpId="haut" moveDownId="bas" />,
    );

    expect(screen.getByRole('textbox')).toHaveAttribute('id', 'texte');
    expect(screen.getByRole('button', { name: 'Monter\u00a0: Réponse 1' })).toHaveAttribute(
      'id',
      'haut',
    );
    expect(screen.getByRole('button', { name: 'Descendre\u00a0: Réponse 1' })).toHaveAttribute(
      'id',
      'bas',
    );
  });
});
