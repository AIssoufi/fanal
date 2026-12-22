import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { CalendarEntry } from '../../types';

/** Post and date that the detail must show before it takes the focus. */
type MovedEntry = Pick<CalendarEntry, 'id' | 'date' | 'time'>;

/** What {@link useFocusMovedPost} gives the week. */
export interface UseFocusMovedPostResult {
  /** Ref of « Déplacer » in the detail. */
  moveRef: RefObject<HTMLButtonElement | null>;
  /** Asks for the focus once the detail shows the post at its new date. */
  focusOnceShown: (moved: MovedEntry) => void;
}

/**
 * Gives the focus back to « Déplacer » of the detail after a move in the week. The posts are read
 * again, and another week may load first, which takes the detail away for a while: the focus waits
 * for the post to show at its new date, then moves once.
 *
 * @param shown The post detailed, if any.
 * @returns The ref of the button, and how to ask for the focus.
 */
export function useFocusMovedPost(shown: MovedEntry | undefined): UseFocusMovedPostResult {
  const moveRef = useRef<HTMLButtonElement>(null);
  const awaitedRef = useRef<MovedEntry | undefined>(undefined);
  const { id, date, time } = shown ?? {};

  useEffect(() => {
    const awaited = awaitedRef.current;
    const isShown = awaited?.id === id && awaited?.date === date && awaited?.time === time;
    if (awaited && isShown) {
      awaitedRef.current = undefined;
      moveRef.current?.focus();
    }
  }, [id, date, time]);

  const focusOnceShown = useCallback((moved: MovedEntry) => {
    awaitedRef.current = moved;
  }, []);

  return { moveRef, focusOnceShown };
}
