import { useState } from 'react';

import { useIsToastShown } from '../../../../hooks/useIsToastShown/useIsToastShown';
import { useToast } from '../../../../hooks/useToast/useToast';
import { SAVING_NOTICE_DELAY_MS } from '../../constants/drag';
import { MOVE_TOAST_GROUP, MOVE_TOASTS } from '../../constants/moveTexts';
import type { PostMove } from '../../utils/drag';
import { type MoveOutcome, useMovePost } from '../useMovePost/useMovePost';

/** A move being saved. */
export interface PendingMove extends PostMove {
  /** Whether it has lasted long enough to say so. */
  isSlow: boolean;
}

/** Parameters of {@link usePendingMoves}. */
export interface UsePendingMovesParams {
  /** Called with the end of each move, « Réessayer » included. */
  onSettled?: (move: PostMove, outcome: MoveOutcome) => void;
}

/** What {@link usePendingMoves} gives the calendar. */
export interface UsePendingMovesResult {
  /** Moves being saved, whose posts already show at their new date. */
  pendingMoves: readonly PendingMove[];
  /** Id of the post just moved, for as long as its toast with « Annuler » shows. */
  movedId: string | undefined;
  /** Saves a move at once. */
  saveMove: (move: PostMove) => void;
}

/** The last move saved, and its toast. */
interface SavedMove {
  /** Id of the post. */
  postId: string;
  /** Id of the toast. */
  toastId: string;
}

/**
 * Saves the moves of the posts dropped on the calendar. Each post shows at its new date from the
 * drop on, and goes back when the move fails; a failure of the network or of the server shows a
 * toast whose « Réessayer » plays the same move again. Several posts may be saved at once.
 *
 * @param params What to do once a move ends.
 * @returns The moves being saved, the post just moved and how to save a move.
 */
export function usePendingMoves({ onSettled }: UsePendingMovesParams = {}): UsePendingMovesResult {
  const [pendingMoves, setPendingMoves] = useState<readonly PendingMove[]>([]);
  const [saved, setSaved] = useState<SavedMove>();
  const { move } = useMovePost();
  const { showToast } = useToast();
  const isSavedToastShown = useIsToastShown(saved?.toastId);

  /**
   * Saves a move, then tells how it ended.
   *
   * @param params The post and its new date.
   */
  async function save({ post, scheduledAt }: PostMove): Promise<void> {
    const withoutPost = (moves: readonly PendingMove[]) =>
      moves.filter((pending) => pending.post.id !== post.id);
    setPendingMoves((moves) => [...withoutPost(moves), { post, scheduledAt, isSlow: false }]);
    const slowTimer = setTimeout(() => {
      setPendingMoves((moves) =>
        moves.map((pending) =>
          pending.post.id === post.id ? { ...pending, isSlow: true } : pending,
        ),
      );
    }, SAVING_NOTICE_DELAY_MS);

    const outcome = await move({ post, scheduledAt });

    clearTimeout(slowTimer);
    setPendingMoves(withoutPost);
    if (outcome.kind === 'moved') {
      setSaved({ postId: post.id, toastId: outcome.toastId });
    }
    if (outcome.kind === 'retry') {
      showToast({
        group: MOVE_TOAST_GROUP,
        tone: 'error',
        message: MOVE_TOASTS.failed,
        actionLabel: MOVE_TOASTS.retry,
        onAction: () => {
          void save({ post, scheduledAt });
        },
      });
    }
    onSettled?.({ post, scheduledAt }, outcome);
  }

  return {
    pendingMoves,
    movedId: isSavedToastShown ? saved?.postId : undefined,
    saveMove: (params) => {
      void save(params);
    },
  };
}
