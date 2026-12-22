import { describe, expect, it } from 'vitest';

import type { PendingMove } from '../hooks/usePendingMoves/usePendingMoves';
import { getMoveStates } from './moveStates';

/**
 * Gives a move being saved.
 *
 * @param id Id of the post.
 * @param isSlow Whether it lasts.
 * @returns The move.
 */
function pending(id: string, isSlow: boolean): PendingMove {
  return { post: { id } as PendingMove['post'], scheduledAt: '2026-12-18T09:00:00Z', isSlow };
}

describe('getMoveStates', () => {
  it('is empty without a move', () => {
    expect(getMoveStates({ pendingMoves: [] }).size).toBe(0);
  });

  it('tells that a post is being saved only once that lasts', () => {
    const states = getMoveStates({
      pendingMoves: [pending('quick', false), pending('slow', true)],
    });

    expect([...states]).toEqual([['slow', 'saving']]);
  });

  it('tells the post held and the post just moved', () => {
    const states = getMoveStates({ heldId: 'held', movedId: 'moved', pendingMoves: [] });

    expect(states.get('held')).toBe('left');
    expect(states.get('moved')).toBe('moved');
  });

  it('shows the place left behind by a post just moved and held again', () => {
    const states = getMoveStates({ heldId: 'post', movedId: 'post', pendingMoves: [] });

    expect([...states]).toEqual([['post', 'left']]);
  });
});
