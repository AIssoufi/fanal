import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

/** What {@link useFocusRequest} gives. */
export interface FocusRequest<Element extends HTMLElement> {
  /** Ref to give to the element that takes the focus. */
  ref: RefObject<Element | null>;
  /**
   * Moves the focus to the element once the component rendered again, so that an element that
   * the same change shows takes it too.
   */
  requestFocus: () => void;
}

/**
 * Moves the focus to an element after a change, such as the time of a new slot once the slot
 * beside it is removed: the button that held the focus is gone, and the focus would otherwise
 * fall to the page. The focus moves after the render that follows the request, when the element
 * is there.
 *
 * @returns The ref of the element and how to ask for the focus.
 */
export function useFocusRequest<Element extends HTMLElement>(): FocusRequest<Element> {
  const ref = useRef<Element>(null);
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    if (requestCount > 0) {
      ref.current?.focus();
    }
  }, [requestCount]);

  const requestFocus = useCallback(() => {
    setRequestCount((count) => count + 1);
  }, []);

  return { ref, requestFocus };
}
