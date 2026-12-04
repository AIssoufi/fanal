import { useEffect, useRef, type RefObject } from 'react';

/**
 * Moves the focus to an element once it appears, when asked, as the title of a step that replaces
 * the previous one: the button the user pressed is gone, and screen readers read the new step from
 * its title. The element needs `tabIndex={-1}` to take the focus without entering the tab order.
 *
 * @param shouldFocus Whether to focus the element when it mounts; later changes do nothing.
 * @returns The ref to give to the element.
 */
export function useFocusOnMount<Element extends HTMLElement>(
  shouldFocus: boolean,
): RefObject<Element | null> {
  const ref = useRef<Element>(null);
  const shouldFocusOnMount = useRef(shouldFocus);

  useEffect(() => {
    if (shouldFocusOnMount.current) {
      ref.current?.focus();
    }
  }, []);

  return ref;
}
