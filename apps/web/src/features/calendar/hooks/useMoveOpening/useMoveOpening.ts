import { useState } from 'react';

import type { PostResponse } from '../../../../api/types';

/** An opening of « Déplacer la publication », or of « Annuler la programmation ? ». */
export interface MoveOpening {
  /** Number of the opening, so that each one starts again from the date of its post. */
  id: number;
  /** The post to move, as the user saw it when they opened the dialog. */
  post: PostResponse;
  /**
   * Day aimed at by a drop that needs another time, `YYYY-MM-DD`: the dialog then opens on that day,
   * at the time of the post, the focus on « Heure ».
   */
  aimedDate?: string;
  /**
   * Whether the time of the post is still ahead on the day aimed at; otherwise the dialog opens with
   * the error of a past date. Not by default.
   */
  isTimeAhead?: boolean;
  /** Whether the dialog is open; the post stays once it closes, until the next opening. */
  isOpen: boolean;
}

/** A drop that needs another time: the post, the day aimed at and whether its time is ahead. */
export type DropOpening = Required<Pick<MoveOpening, 'post' | 'aimedDate'>> &
  Pick<MoveOpening, 'isTimeAhead'>;

/** What {@link useMoveOpening} gives a view of the calendar. */
export interface UseMoveOpeningResult {
  /** The last opening, for the dialog; none before the first one. */
  opening: MoveOpening | undefined;
  /** Opens the dialog on the post of this id; an id that is not in the posts opens nothing. */
  openMove: (postId: string) => void;
  /** Opens the dialog after a drop that needs another time. */
  openMoveOn: (drop: DropOpening) => void;
  /** Closes the dialog. */
  closeMove: () => void;
}

/**
 * Opens « Déplacer la publication », or « Annuler la programmation ? », on a post of a view of the
 * calendar.
 *
 * The dialog keeps the post as it was when it opened: the request carries the date that the user
 * saw, even when the calendar is read again meanwhile.
 *
 * @param posts Posts of the view.
 * @returns The opening, and how to open and close the dialog.
 */
export function useMoveOpening(posts: readonly PostResponse[]): UseMoveOpeningResult {
  const [opening, setOpening] = useState<MoveOpening>();

  /**
   * Starts a new opening.
   *
   * @param next The post, and the day aimed at, if any.
   */
  const open = (next: Pick<MoveOpening, 'post' | 'aimedDate' | 'isTimeAhead'>) => {
    setOpening((last) => ({ id: (last?.id ?? 0) + 1, ...next, isOpen: true }));
  };

  return {
    opening,
    openMove: (postId) => {
      const post = posts.find(({ id }) => id === postId);
      if (post) {
        open({ post });
      }
    },
    openMoveOn: open,
    closeMove: () => {
      setOpening((last) => last && { ...last, isOpen: false });
    },
  };
}
