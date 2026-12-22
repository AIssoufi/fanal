import { useEffect, useRef } from 'react';

import { ARROW_HOLD_MS, ARROW_REPEAT_MS } from '../../constants/drag';
import type { ArrowDirection } from '../../types';

/** Parameters of {@link useArrowHold}. */
export interface UseArrowHoldParams {
  /** Arrow of the header under the post held, if any. */
  arrow: ArrowDirection | undefined;
  /** Shows the page of the arrow. The latest one given is called. */
  onTurn: (arrow: ArrowDirection) => void;
}

/**
 * Turns the pages of the calendar while a post is held over an arrow of its header: the first one
 * after 600 ms, then one every 900 ms. Leaving the arrow starts the wait again.
 *
 * @param params The arrow and how to turn the page.
 */
export function useArrowHold({ arrow, onTurn }: UseArrowHoldParams): void {
  const onTurnRef = useRef(onTurn);

  useEffect(() => {
    onTurnRef.current = onTurn;
  });

  useEffect(() => {
    if (arrow === undefined) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout>;
    const turn = () => {
      onTurnRef.current(arrow);
      timer = setTimeout(turn, ARROW_REPEAT_MS);
    };
    timer = setTimeout(turn, ARROW_HOLD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [arrow]);
}
