import { useCallback, useLayoutEffect, useState } from 'react';

import { findPostLink, playLanding } from './utils';

/** A post that was let go, or put back. */
export interface SettledPost {
  /** Id of the post. */
  postId: string;
  /** Where its card was let go; it does not travel without it. */
  from?: DOMRect;
}

/**
 * Once the calendar shows a post at its place, moves its card there from where it was let go, and
 * gives it the focus.
 *
 * @returns The function to call when a post is let go or put back.
 */
export function useSettledPost(): (settled: SettledPost) => void {
  const [settled, setSettled] = useState<SettledPost>();

  // Before the browser paints, so that the card never shows at its place before it travels.
  useLayoutEffect(() => {
    if (!settled) {
      return;
    }
    const link = findPostLink(settled.postId);
    link?.focus({ preventScroll: true });
    if (link && settled.from) {
      playLanding({ element: link, from: settled.from });
    }
  }, [settled]);

  return useCallback((next: SettledPost) => {
    setSettled({ ...next });
  }, []);
}
