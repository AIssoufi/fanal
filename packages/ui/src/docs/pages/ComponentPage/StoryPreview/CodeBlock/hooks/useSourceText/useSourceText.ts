import { type RefObject, useEffect, useState } from 'react';

import { readSourceText } from '../../utils/sourceText';

/** What the hook watches in the rendered block: its nodes and their texts, at any depth. */
const OBSERVED_CHANGES: MutationObserverInit = {
  childList: true,
  characterData: true,
  subtree: true,
};

/**
 * Follows the code that a source block renders into an element, such as the `Source` block of
 * Storybook, which shows a placeholder first, then the code once highlighted.
 *
 * @param containerRef The element that holds the rendered block.
 * @returns The code (see {@link readSourceText}), updated at each change of the block.
 */
export function useSourceText(containerRef: RefObject<HTMLElement | null>): string {
  const [text, setText] = useState('');

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return undefined;
    }
    const read = () => {
      setText(readSourceText(container));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(container, OBSERVED_CHANGES);
    return () => {
      observer.disconnect();
    };
  }, [containerRef]);

  return text;
}
