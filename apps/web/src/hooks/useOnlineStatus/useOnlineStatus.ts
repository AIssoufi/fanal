import { useSyncExternalStore } from 'react';

/** Browser events that tell the network came back or went away. */
const NETWORK_EVENTS = ['online', 'offline'] as const;

/**
 * Listens to the network changes of the browser.
 *
 * @param onChange Called on each change.
 * @returns Stops listening.
 */
function subscribe(onChange: () => void): () => void {
  NETWORK_EVENTS.forEach((eventName) => {
    window.addEventListener(eventName, onChange);
  });
  return () => {
    NETWORK_EVENTS.forEach((eventName) => {
      window.removeEventListener(eventName, onChange);
    });
  };
}

/**
 * Reads whether the browser has a network. Only an explicit `false` counts as offline, so a
 * browser that does not tell is taken as online.
 *
 * @returns Whether the browser is online.
 */
function readIsOnline(): boolean {
  // Typed as a boolean, but read from the browser: compare it as an unknown value.
  const reportedOnline: unknown = navigator.onLine;
  return reportedOnline !== false;
}

/**
 * Reads the network state where there is no browser: online.
 *
 * @returns Always true.
 */
function readIsOnlineOnServer(): boolean {
  return true;
}

/**
 * Tells whether the browser has a network, and renders again when it goes away or comes back.
 *
 * @returns Whether the browser is online.
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, readIsOnline, readIsOnlineOnServer);
}
