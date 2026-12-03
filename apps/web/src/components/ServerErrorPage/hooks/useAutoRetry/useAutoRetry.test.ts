import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AUTO_RETRY_DELAY_MS } from '../../constants';
import { useAutoRetry, type UseAutoRetryParams } from './useAutoRetry';

describe('useAutoRetry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plans nothing before a try failed', () => {
    const onRetry = vi.fn();
    renderHook(() => {
      useAutoRetry({ failedAttempts: 0, onRetry });
    });

    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS * 2);

    expect(onRetry).not.toHaveBeenCalled();
  });

  it('tries again once the delay is over, not a moment before', () => {
    const onRetry = vi.fn();
    renderHook(() => {
      useAutoRetry({ failedAttempts: 1, onRetry });
    });

    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS - 1);
    expect(onRetry).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('plans the next try from the latest failure', () => {
    const onRetry = vi.fn();
    const { rerender } = renderHook(
      (params: UseAutoRetryParams) => {
        useAutoRetry(params);
      },
      { initialProps: { failedAttempts: 1, onRetry } },
    );

    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS / 2);
    rerender({ failedAttempts: 2, onRetry });
    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS / 2);
    expect(onRetry).not.toHaveBeenCalled();

    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS / 2);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler given', () => {
    const firstRetry = vi.fn();
    const latestRetry = vi.fn();
    const { rerender } = renderHook(
      (params: UseAutoRetryParams) => {
        useAutoRetry(params);
      },
      { initialProps: { failedAttempts: 1, onRetry: firstRetry } },
    );

    rerender({ failedAttempts: 1, onRetry: latestRetry });
    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS);

    expect(firstRetry).not.toHaveBeenCalled();
    expect(latestRetry).toHaveBeenCalledTimes(1);
  });

  it('drops the planned try when the page goes away', () => {
    const onRetry = vi.fn();
    const { unmount } = renderHook(() => {
      useAutoRetry({ failedAttempts: 1, onRetry });
    });

    unmount();
    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS);

    expect(onRetry).not.toHaveBeenCalled();
  });

  it.each([-1, 0.5, Number.NaN, undefined])('plans nothing for %j failed tries', (count) => {
    const onRetry = vi.fn();
    renderHook(() => {
      useAutoRetry({ failedAttempts: count, onRetry });
    });

    vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS);

    expect(onRetry).not.toHaveBeenCalled();
  });

  it('does not throw without a handler', () => {
    renderHook(() => {
      useAutoRetry({ failedAttempts: 1 });
    });

    expect(() => vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS)).not.toThrow();
  });
});
