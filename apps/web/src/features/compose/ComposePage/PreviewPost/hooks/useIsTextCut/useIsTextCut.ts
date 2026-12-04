import { type RefObject, useLayoutEffect, useState } from 'react';

/** Parameters of {@link useIsTextCut}. */
export interface UseIsTextCutParams {
  /** Element whose height may cut its text. */
  elementRef: RefObject<HTMLElement | null>;
  /**
   * Value that changes the text or the room it has, such as the text and its number of lines:
   * each change measures the element again.
   */
  watch?: unknown;
}

/**
 * Tells whether an element cuts its text, its content being taller than the element. It
 * measures the element before it shows, after each change of `watch`, and whenever its size
 * changes, such as when the window narrows.
 *
 * @param params The element and the value that changes its text.
 * @returns Whether the element cuts its text; `false` before it is on the page.
 */
export function useIsTextCut({ elementRef, watch }: UseIsTextCutParams): boolean {
  const [isCut, setIsCut] = useState(false);

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) {
      return undefined;
    }
    /** Compares the height of the content with the height of the element. */
    function measure(target: HTMLElement): void {
      setIsCut(target.scrollHeight > target.clientHeight);
    }
    measure(element);
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      measure(element);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [elementRef, watch]);

  return isCut;
}
