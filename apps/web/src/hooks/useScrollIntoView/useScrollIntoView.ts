import { type RefObject, useEffect, useRef } from 'react';

/**
 * Brings an element into view each time what it shows changes, such as a refusal at the end of a
 * dialog that scrolls on a phone: it would otherwise appear out of sight. An element already in
 * view does not move.
 *
 * As for `useFocusWhen`, the component that calls it runs its effects after those of its
 * children, so the element scrolls after a native `<dialog>` it renders has opened. Call the hook
 * after those that move the focus, which scrolls too.
 *
 * @param shown What the element shows, compared by identity; nothing scrolls while `undefined`.
 * @returns The ref to give to the element.
 */
export function useScrollIntoView<Shown extends Element>(shown: unknown): RefObject<Shown | null> {
  const ref = useRef<Shown>(null);

  useEffect(() => {
    if (shown !== undefined) {
      ref.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [shown]);

  return ref;
}
