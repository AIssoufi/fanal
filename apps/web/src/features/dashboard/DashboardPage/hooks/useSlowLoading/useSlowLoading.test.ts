import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createQueryWrapper, createTestQueryClient } from '../../../../../test/query';
import { useSlowLoading } from './useSlowLoading';

/**
 * Lets some time go by on the fake clock.
 *
 * @param ms The time, in milliseconds.
 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('useSlowLoading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns slow after 10 seconds of loading, not before', () => {
    const { result } = renderHook(() => useSlowLoading({ isLoading: true }), {
      wrapper: createQueryWrapper(),
    });

    wait(9_999);
    expect(result.current.isSlow).toBe(false);
    wait(1);
    expect(result.current.isSlow).toBe(true);
  });

  it('never turns slow when nothing loads', () => {
    const { result } = renderHook(() => useSlowLoading({ isLoading: false }), {
      wrapper: createQueryWrapper(),
    });

    expect(vi.getTimerCount()).toBe(0);
    wait(60_000);
    expect(result.current.isSlow).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reads the active queries again on a retry, and waits the whole delay again', () => {
    const queryClient = createTestQueryClient();
    const refetch = vi.spyOn(queryClient, 'refetchQueries').mockResolvedValue(undefined);
    const { result } = renderHook(() => useSlowLoading({ isLoading: true }), {
      wrapper: createQueryWrapper(queryClient),
    });
    wait(10_000);

    act(() => {
      result.current.retry();
    });

    expect(refetch).toHaveBeenCalledExactlyOnceWith({ type: 'active' });
    expect(result.current.isSlow).toBe(false);
    wait(9_999);
    expect(result.current.isSlow).toBe(false);
    wait(1);
    expect(result.current.isSlow).toBe(true);
  });

  it('stops being slow once the data arrives, and waits again for a new loading', () => {
    const { result, rerender } = renderHook(
      ({ isLoading }: { isLoading: boolean }) => useSlowLoading({ isLoading }),
      { wrapper: createQueryWrapper(), initialProps: { isLoading: true } },
    );
    wait(10_000);

    rerender({ isLoading: false });
    expect(result.current.isSlow).toBe(false);
    rerender({ isLoading: true });
    expect(result.current.isSlow).toBe(false);
    wait(9_999);
    expect(result.current.isSlow).toBe(false);
    wait(1);
    expect(result.current.isSlow).toBe(true);
  });

  it.each([[500], [0]])('takes the delay it is given, %d ms', (delayMs) => {
    const { result } = renderHook(() => useSlowLoading({ isLoading: true, delayMs }), {
      wrapper: createQueryWrapper(),
    });

    wait(delayMs);
    expect(result.current.isSlow).toBe(true);
  });

  it.each([[Number.NaN], [-1], [Number.POSITIVE_INFINITY]])(
    'waits 10 seconds for a delay of %d',
    (delayMs) => {
      const { result } = renderHook(() => useSlowLoading({ isLoading: true, delayMs }), {
        wrapper: createQueryWrapper(),
      });

      wait(9_999);
      expect(result.current.isSlow).toBe(false);
      wait(1);
      expect(result.current.isSlow).toBe(true);
    },
  );

  it('stops its timer when the page goes away', () => {
    const { unmount } = renderHook(() => useSlowLoading({ isLoading: true }), {
      wrapper: createQueryWrapper(),
    });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
