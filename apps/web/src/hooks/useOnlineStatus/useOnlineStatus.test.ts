import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setNetwork } from '../../test/network';
import { useOnlineStatus } from './useOnlineStatus';

describe('useOnlineStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the network of the browser', () => {
    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('starts offline when the browser has no network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(false);
  });

  it('follows the network as it goes away and comes back', () => {
    const { result } = renderHook(() => useOnlineStatus());

    setNetwork(false);
    expect(result.current).toBe(false);

    setNetwork(true);
    expect(result.current).toBe(true);
  });

  it.each([undefined, null, 'false', 0])('takes the unclear value %j as online', (value) => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value as unknown as boolean);

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('stops listening once unmounted', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useOnlineStatus());

    unmount();

    expect(removeListener).toHaveBeenCalledWith('online', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('offline', expect.any(Function));
  });
});
