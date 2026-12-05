import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { ThreadCard } from './ThreadCard';

/** Thread of the Main mockup, after its first message. */
const THREAD = [
  'Le verrier cueille le verre en fusion à 1 100 °C, puis le souffle et le tourne pour lui donner sa forme. Chaque pièce est unique.',
  'Après une nuit de refroidissement lent, on monte la douille et le câble textile. Résultat jeudi en boutique.',
];

/** First message of the thread of the Main mockup. */
const BODY =
  'Comment naît une suspension en verre soufflé ? Les 5 étapes, de la canne à souffler jusqu’au luminaire allumé.';

describe('ThreadCard', () => {
  it('offers to create a thread without props', async () => {
    const onEdit = vi.fn();
    const { container } = render(<ThreadCard onEdit={onEdit} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Fil de publications' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sur X, un texte long passe mieux découpé en fil.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Créer un fil' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  // The Main mockup writes 112 and 131 for the first two texts, which count 110 and 129.
  it('lists the messages of the thread with their count on X', async () => {
    const { container } = render(<ThreadCard body={BODY} thread={THREAD} />);

    expect(screen.getByText('3 messages enchaînés, publiés en fil sur X')).toBeInTheDocument();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Message principal · 110 / 280');
    expect(items[1]).toHaveTextContent('Réponse 1 · 129 / 280');
    expect(items[2]).toHaveTextContent('Réponse 2 · 108 / 280');
    expect(items[2]).toHaveTextContent(THREAD[1] ?? '');
    expect(screen.getByRole('button', { name: 'Modifier le fil' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('counts the signature of the X accounts in the first message only', () => {
    render(
      <ThreadCard body={BODY} thread={THREAD} signatures={{ x: ['Lumen'], facebook: ['A'] }} />,
    );

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Message principal · 117 / 280');
    expect(items[1]).toHaveTextContent('Réponse 1 · 129 / 280');
  });

  it('shows the error of the thread, described on its button', () => {
    render(<ThreadCard body={BODY} thread={THREAD} id="fil" error="1 message trop long pour X" />);

    expect(screen.getByRole('button', { name: 'Modifier le fil' })).toHaveAccessibleDescription(
      '1 message trop long pour X',
    );
    expect(document.getElementById('fil')).toContainElement(
      screen.getByRole('button', { name: 'Modifier le fil' }),
    );
  });

  it('describes nothing for a blank error', () => {
    render(<ThreadCard body={BODY} thread={THREAD} error="  " />);

    expect(screen.getByRole('button', { name: 'Modifier le fil' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('shows a locked thread without button, and no card for a locked single post', () => {
    const { rerender, container } = render(<ThreadCard body={BODY} thread={THREAD} readOnly />);

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('button')).toBeNull();

    rerender(<ThreadCard body={BODY} readOnly />);
    expect(container).toBeEmptyDOMElement();
  });
});
