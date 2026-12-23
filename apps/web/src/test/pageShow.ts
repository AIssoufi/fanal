import { act } from '@testing-library/react';

/** Parameters of {@link showPage}. */
export interface ShowPageParams {
  /** Whether the page comes back from the cache of the browser, as it was when the user left. */
  persisted: boolean;
}

/**
 * Sends a `pageshow` event, as the browser does when the page shows again.
 *
 * @param params Where the page comes from.
 */
export function showPage({ persisted }: ShowPageParams): void {
  const event = new Event('pageshow');
  Object.defineProperty(event, 'persisted', { value: persisted });
  act(() => {
    window.dispatchEvent(event);
  });
}
