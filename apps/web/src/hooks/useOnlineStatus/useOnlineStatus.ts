import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/**
 * Listens to the network state of TanStack Query.
 *
 * @param onChange Called on each change.
 * @returns Stops listening.
 */
function subscribe(onChange: () => void): () => void {
  return onlineManager.subscribe(onChange);
}

/**
 * Reads whether TanStack Query takes the app as online.
 *
 * @returns Whether the app is online.
 */
function readIsOnline(): boolean {
  return onlineManager.isOnline();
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
 * Tells whether the app is online, as the data layer sees it, and renders again when that
 * changes. It follows the `online` and `offline` events of the browser, starts from its state
 * when the query client is created, and turns online when the API answers a new try while the
 * browser still says it is offline. Reads and changes wait while it is offline.
 *
 * @returns Whether the app is online.
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, readIsOnline, readIsOnlineOnServer);
}
