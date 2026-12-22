import type { EventMoveState } from '@fanal/ui';

import type { PendingMove } from '../hooks/usePendingMoves/usePendingMoves';

/** Parameters of {@link getMoveStates}. */
export interface GetMoveStatesParams {
  /** Id of the post held, if any. */
  heldId?: string;
  /** Id of the post just moved, if any. */
  movedId?: string;
  /** Moves being saved. */
  pendingMoves: readonly PendingMove[];
}

/**
 * Gives the step of the move of each post that the calendar draws differently: just moved, being
 * saved once that lasts, or held, which wins over the others.
 *
 * @param params The post held, the post just moved and the moves being saved.
 * @returns The step of each post, by id.
 */
export function getMoveStates({
  heldId,
  movedId,
  pendingMoves,
}: GetMoveStatesParams): ReadonlyMap<string, EventMoveState> {
  const states = new Map<string, EventMoveState>();
  if (movedId !== undefined) {
    states.set(movedId, 'moved');
  }
  for (const { post, isSlow } of pendingMoves) {
    if (isSlow) {
      states.set(post.id, 'saving');
    }
  }
  if (heldId !== undefined) {
    states.set(heldId, 'left');
  }
  return states;
}
