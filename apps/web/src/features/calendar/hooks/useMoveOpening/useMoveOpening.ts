import { useState } from 'react';

import type { PostResponse } from '../../../../api/types';

/** An opening of « Déplacer la publication », or of « Annuler la programmation ? ». */
export interface MoveOpening {
  /** Number of the opening, so that each one starts again from the date of its post. */
  id: number;
  /** The post to move, as the user saw it when they opened the dialog. */
  post: PostResponse;
  /** Whether the dialog is open; the post stays once it closes, until the next opening. */
  isOpen: boolean;
}

/** What {@link useMoveOpening} gives a view of the calendar. */
export interface UseMoveOpeningResult {
  /** The last opening, for the dialog; none before the first one. */
  opening: MoveOpening | undefined;
  /** Opens the dialog on the post of this id; an id that is not in the posts opens nothing. */
  openMove: (postId: string) => void;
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

  return {
    opening,
    openMove: (postId) => {
      const post = posts.find(({ id }) => id === postId);
      if (post) {
        setOpening((last) => ({ id: (last?.id ?? 0) + 1, post, isOpen: true }));
      }
    },
    closeMove: () => {
      setOpening((last) => last && { ...last, isOpen: false });
    },
  };
}
