import { type RefObject, useEffect, useRef } from 'react';

/**
 * Moves the focus to an element each time a condition turns true, such as a form shown in a
 * dialog: on its opening, and again when it comes back after a step. The parent component that
 * calls it runs its effects after those of its children, so the focus lands after a native
 * `<dialog>` it renders has opened and focused its first button.
 *
 * @param isShown Whether the element should take the focus: each change to `true` moves it.
 * @returns The ref to give to the element.
 */
export function useFocusWhen<Element extends HTMLElement>(
  isShown: boolean,
): RefObject<Element | null> {
  const ref = useRef<Element>(null);

  useEffect(() => {
    if (isShown) {
      ref.current?.focus();
    }
  }, [isShown]);

  return ref;
}
