import { act } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * Puts the browser online or offline, as the network would: `navigator.onLine` changes, then
 * the window receives the matching event. Restore it with `vi.restoreAllMocks()`.
 *
 * @param isOnline Whether the network is there.
 */
export function setNetwork(isOnline: boolean): void {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  act(() => {
    window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
  });
}
