import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setNetwork } from '../../../../../test/network';
import { RECONNECTED_NOTICE_DURATION_MS } from '../../constants';
import { useConnectionState } from './useConnectionState';

/**
 * Lets the time run.
 *
 * @param ms Milliseconds to let run.
 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('useConnectionState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows nothing while online', () => {
    const { result } = renderHook(() => useConnectionState());

    expect(result.current).toBe('online');
  });

  it('starts offline when the page opens without a network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    const { result } = renderHook(() => useConnectionState());

    expect(result.current).toBe('offline');
  });

  it('stays offline as long as the network is away', () => {
    const { result } = renderHook(() => useConnectionState());

    setNetwork(false);
    wait(RECONNECTED_NOTICE_DURATION_MS * 3);

    expect(result.current).toBe('offline');
  });

  it('tells the network came back, then shows nothing once the notice is over', () => {
    const { result } = renderHook(() => useConnectionState());
    setNetwork(false);

    setNetwork(true);
    expect(result.current).toBe('reconnected');

    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    expect(result.current).toBe('reconnected');

    wait(1);
    expect(result.current).toBe('online');
  });

  it('goes back offline when the network drops during the notice', () => {
    const { result } = renderHook(() => useConnectionState());
    setNetwork(false);
    setNetwork(true);

    setNetwork(false);
    wait(RECONNECTED_NOTICE_DURATION_MS);

    expect(result.current).toBe('offline');
  });

  it('gives the full notice again after a second return', () => {
    const { result } = renderHook(() => useConnectionState());
    setNetwork(false);
    setNetwork(true);
    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    setNetwork(false);
    setNetwork(true);

    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    expect(result.current).toBe('reconnected');

    wait(1);
    expect(result.current).toBe('online');
  });
});
