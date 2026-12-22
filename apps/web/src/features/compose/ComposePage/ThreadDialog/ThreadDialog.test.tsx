import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { ThreadDialog, type ThreadDialogProps } from './ThreadDialog';

/** Thread of the tests, after its text. */
const THREAD = ['Le verrier cueille le verre.', 'On monte la douille.'];

/**
 * Renders the dialog open on the thread of the tests.
 *
 * @param props Props other than the thread.
 * @returns The result of the render.
 */
function renderOpen(props: ThreadDialogProps = {}) {
  return render(
    <ThreadDialog open body={'Comment naît une suspension\u00a0?'} thread={THREAD} {...props} />,
  );
}

/**
 * Finds the dialog.
 *
 * @returns The "Créer un fil" dialog.
 */
function dialog() {
  return screen.getByRole('dialog', { name: 'Créer un fil' });
}

/**
 * Reads the values of the messages, in their order.
 *
 * @returns The value of each text area.
 */
function values() {
  return within(dialog())
    .getAllByRole<HTMLTextAreaElement>('textbox')
    .map((field) => field.value);
}

describe('ThreadDialog', () => {
  it('renders nothing open without props', () => {
    render(<ThreadDialog />);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('opens a single post with an empty first reply, as the Thread mockup', async () => {
    render(<ThreadDialog open body="Texte" />);

    expect(dialog()).toHaveAccessibleDescription(
      'Sur X, les messages sont publiés à la suite. Sur Facebook et LinkedIn, seul le premier est publié et les suivants deviennent des commentaires.',
    );
    expect(screen.getByRole('textbox', { name: 'Message principal' })).toHaveValue('Texte');
    expect(screen.getByRole('textbox', { name: 'Réponse 1' })).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('2 messages dans le fil');
    expect(await findAxeViolations(document.body)).toEqual([]);
  });

  it('adds a reply and focuses it, then removes it and focuses the message before', async () => {
    renderOpen();

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une réponse' }));
    expect(screen.getByRole('textbox', { name: 'Réponse 3' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('4 messages dans le fil');

    await userEvent.click(screen.getByRole('button', { name: 'Retirer\u00a0: Réponse 3' }));
    expect(screen.queryByRole('textbox', { name: 'Réponse 3' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Réponse 2' })).toHaveFocus();
  });

  it('moves a message with the keyboard, the focus on its button', async () => {
    renderOpen();
    screen.getByRole('button', { name: 'Monter\u00a0: Réponse 2' }).focus();

    await userEvent.keyboard('{Enter}');
    expect(values()).toEqual([
      'Comment naît une suspension\u00a0?',
      'On monte la douille.',
      THREAD[0],
    ]);
    expect(screen.getByRole('button', { name: 'Monter\u00a0: Réponse 1' })).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(values()).toEqual([
      'On monte la douille.',
      'Comment naît une suspension\u00a0?',
      THREAD[0],
    ]);
    expect(
      screen.getByRole('button', { name: 'Descendre\u00a0: Message principal' }),
    ).toHaveFocus();
  });

  it('counts the messages too long for X in the footer', async () => {
    renderOpen();

    await userEvent.click(screen.getByRole('textbox', { name: 'Réponse 1' }));
    await userEvent.paste('a'.repeat(300));

    expect(screen.getByRole('status')).toHaveTextContent('1 message trop long pour X');
    expect(screen.getByRole('textbox', { name: 'Réponse 1' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('inserts the text and the replies that hold something', async () => {
    const onInsert = vi.fn();
    renderOpen({ onInsert });

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une réponse' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Réponse 3' }), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Insérer le fil' }));

    expect(onInsert).toHaveBeenCalledWith({
      body: 'Comment naît une suspension\u00a0?',
      thread: THREAD,
    });
  });

  it('closes with "Annuler", "Fermer" and Escape', async () => {
    const onClose = vi.fn();
    renderOpen({ onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    // jsdom does not send the `cancel` event that browsers send on Escape.
    fireEvent(dialog(), new Event('cancel', { cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('starts again from the draft when it opens again', async () => {
    const { rerender } = renderOpen();
    await userEvent.click(screen.getByRole('button', { name: 'Retirer\u00a0: Réponse 2' }));

    rerender(<ThreadDialog body={'Comment naît une suspension\u00a0?'} thread={THREAD} />);
    rerender(<ThreadDialog open body={'Comment naît une suspension\u00a0?'} thread={THREAD} />);

    expect(values()).toEqual(['Comment naît une suspension\u00a0?', ...THREAD]);
  });

  it('stops adding replies at 25 messages', () => {
    const thread = Array.from({ length: 24 }, (_, index) => `Réponse ${String(index + 1)}`);
    render(<ThreadDialog open body="Texte" thread={thread} />);

    expect(screen.getByRole('button', { name: 'Ajouter une réponse' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('25 messages dans le fil');
  });
});
