import { useCallback, useSyncExternalStore } from 'react';

/**
 * Tells whether the window can read a media query, which jsdom cannot: its `matchMedia` may be
 * missing or not a function, whatever its type says.
 *
 * @returns Whether `window.matchMedia` is a function.
 */
function canMatchMedia(): boolean {
  const matchMedia: unknown = Reflect.get(window, 'matchMedia');
  return typeof matchMedia === 'function';
}

/**
 * Gives the list of a media query, when the browser can read it.
 *
 * @param query The media query, such as `screen and (max-width: 767.98px)`.
 * @returns Its list, or `undefined` for an empty query or without `matchMedia`, as in jsdom.
 */
function getMediaQueryList(query: string): MediaQueryList | undefined {
  const canMatch = canMatchMedia() && query.trim() !== '';
  return canMatch ? window.matchMedia(query) : undefined;
}

/** Called once nothing is listened to: an unsubscribe that has nothing to remove. */
function ignoreChanges(): void {
  // Nothing was subscribed.
}

/**
 * Tells whether a media query matches the window, and follows it as the window changes size,
 * for a part of a page whose tree differs on a tablet or a phone, such as the calendar. For a
 * part that only hides or reshapes, prefer the classes of `styles/visibility.css.ts`.
 *
 * @param query The media query, such as {@link TABLET_ONLY_MEDIA}.
 * @returns Whether it matches; `false` for an empty query, or without `matchMedia`.
 * @example const isTablet = useMediaQuery(TABLET_ONLY_MEDIA);
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = getMediaQueryList(query);
      if (!list) {
        return ignoreChanges;
      }
      list.addEventListener('change', onChange);
      return () => {
        list.removeEventListener('change', onChange);
      };
    },
    [query],
  );
  const getSnapshot = useCallback(() => getMediaQueryList(query)?.matches ?? false, [query]);
  return useSyncExternalStore(subscribe, getSnapshot);
}
