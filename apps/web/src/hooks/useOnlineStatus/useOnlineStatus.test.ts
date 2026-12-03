import { onlineManager } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '../../test/query';
import { setNetwork } from '../../test/network';
import { useOnlineStatus } from './useOnlineStatus';

describe('useOnlineStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is online by default', () => {
    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('starts offline when the app starts without a network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    createTestQueryClient();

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

  it('turns online when the data layer is put back online', () => {
    const { result } = renderHook(() => useOnlineStatus());
    setNetwork(false);

    act(() => {
      onlineManager.setOnline(true);
    });

    expect(result.current).toBe(true);
  });

  it.each([undefined, null, 'false', 0])('takes the unclear value %j as online', (value) => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value as unknown as boolean);
    createTestQueryClient();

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
