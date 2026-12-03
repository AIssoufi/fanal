import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TOAST_DURATION_MS } from '../../../../constants';
import { useDismissTimer, type UseDismissTimerParams } from './useDismissTimer';

describe('useDismissTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('takes the toast away once the time is over, not a moment before', () => {
    const onDismiss = vi.fn();
    renderHook(() => {
      useDismissTimer({ onDismiss });
    });

    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the toast while the time does not run', () => {
    const onDismiss = vi.fn();
    renderHook(() => {
      useDismissTimer({ isRunning: false, onDismiss });
    });

    vi.advanceTimersByTime(TOAST_DURATION_MS * 3);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('starts the time again in full after a pause', () => {
    const onDismiss = vi.fn();
    const { rerender } = renderHook(
      (params: UseDismissTimerParams) => {
        useDismissTimer(params);
      },
      { initialProps: { isRunning: true, onDismiss } },
    );

    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    rerender({ isRunning: false, onDismiss });
    rerender({ isRunning: true, onDismiss });
    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler given', () => {
    const firstDismiss = vi.fn();
    const latestDismiss = vi.fn();
    const { rerender } = renderHook(
      (params: UseDismissTimerParams) => {
        useDismissTimer(params);
      },
      { initialProps: { onDismiss: firstDismiss } },
    );

    rerender({ onDismiss: latestDismiss });
    vi.advanceTimersByTime(TOAST_DURATION_MS);

    expect(firstDismiss).not.toHaveBeenCalled();
    expect(latestDismiss).toHaveBeenCalledTimes(1);
  });

  it('stops the time when the toast goes away', () => {
    const onDismiss = vi.fn();
    const { unmount } = renderHook(() => {
      useDismissTimer({ onDismiss });
    });

    unmount();
    vi.advanceTimersByTime(TOAST_DURATION_MS);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('does not throw without a handler', () => {
    renderHook(() => {
      useDismissTimer({});
    });

    expect(() => vi.advanceTimersByTime(TOAST_DURATION_MS)).not.toThrow();
  });
});
