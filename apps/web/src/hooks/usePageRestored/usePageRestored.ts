import { useEffect } from 'react';

/**
 * Calls a function when the browser shows the page again from its cache, as it was when the user
 * left it for another site: back from Google with the back button, a button that was starting the
 * sign-in still says so, and nothing else would tell it to stop. The first show of the page, and a
 * page that the browser loads again, call nothing.
 *
 * @param onRestored What to do then; keep it stable (`useCallback`), a new one is listened to anew.
 */
export function usePageRestored(onRestored: () => void): void {
  useEffect(() => {
    /** Tells a page that comes from the cache from one that has just loaded. */
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        onRestored();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [onRestored]);
}
