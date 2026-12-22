import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFocusMovedPost } from './useFocusMovedPost';

/** The post before and after its move. */
const BEFORE = { id: 'portrait', date: '2026-12-03', time: '12:00' };
const AFTER = { id: 'portrait', date: '2026-12-10', time: '12:00' };

/** A post that the detail shows or waits for. */
type ShownPost = typeof BEFORE & { canMove?: boolean };

/** Detail of a post, whose « Déplacer » shows only with a post, and the end of a move. */
function Detail({ shown, awaited = AFTER }: { shown?: ShownPost; awaited?: ShownPost }) {
  const { moveRef, focusOnceShown } = useFocusMovedPost(shown);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          focusOnceShown(awaited);
        }}
      >
        Fin
      </button>
      {shown && (
        <button type="button" ref={moveRef}>
          Déplacer
        </button>
      )}
    </>
  );
}

describe('useFocusMovedPost', () => {
  it('waits for the post at its new date, even once the detail went away', () => {
    const { rerender } = render(<Detail shown={BEFORE} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fin' }));
    rerender(<Detail shown={{ ...BEFORE }} />);
    expect(screen.getByRole('button', { name: 'Déplacer' })).not.toHaveFocus();

    rerender(<Detail />);
    rerender(<Detail shown={AFTER} />);

    expect(screen.getByRole('button', { name: 'Déplacer' })).toHaveFocus();
  });

  it('moves the focus once', () => {
    const { rerender } = render(<Detail shown={BEFORE} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fin' }));
    rerender(<Detail shown={AFTER} />);
    screen.getByRole('button', { name: 'Déplacer' }).blur();

    rerender(<Detail shown={BEFORE} />);
    rerender(<Detail shown={AFTER} />);

    expect(screen.getByRole('button', { name: 'Déplacer' })).not.toHaveFocus();
  });

  it('waits for the right to move a post that keeps its date', () => {
    const awaited = { ...BEFORE, canMove: true };
    const { rerender } = render(<Detail shown={{ ...BEFORE, canMove: false }} awaited={awaited} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fin' }));
    rerender(<Detail shown={{ ...BEFORE, canMove: false }} awaited={awaited} />);
    expect(screen.getByRole('button', { name: 'Déplacer' })).not.toHaveFocus();

    rerender(<Detail shown={awaited} awaited={awaited} />);

    expect(screen.getByRole('button', { name: 'Déplacer' })).toHaveFocus();
  });

  it('never takes the focus unasked', () => {
    const { rerender } = render(<Detail shown={BEFORE} />);
    rerender(<Detail shown={AFTER} />);

    expect(document.body).toHaveFocus();
  });
});
