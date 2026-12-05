import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import { SLOW_LOADING_DELAY_MS } from './constants';

/** Parameters of {@link useSlowLoading}. */
export interface UseSlowLoadingParams {
  /** Whether the data of the page is still loading. */
  isLoading: boolean;
  /**
   * Time after which the loading is slow, in milliseconds; a negative or non-finite one takes the
   * default.
   *
   * @default 10_000
   */
  delayMs?: number;
}

/** How a loading goes, and how to start it over. */
export interface SlowLoading {
  /** Whether the loading lasted beyond the delay, since it started or since the last retry. */
  isSlow: boolean;
  /** Reads the data shown on the page again and starts the delay over. */
  retry: () => void;
}

/**
 * Reads a delay given by the caller.
 *
 * @param delayMs The delay, in milliseconds.
 * @returns The delay, or the default one for a negative or non-finite delay.
 */
function readDelay(delayMs: number): number {
  const isValid = Number.isFinite(delayMs) && delayMs >= 0;
  return isValid ? delayMs : SLOW_LOADING_DELAY_MS;
}

/**
 * Tells when a loading lasts too long, to offer to retry it, as the DashboardLoading mockup does
 * after 10 seconds. A retry reads again every query on the page and starts the delay over; the
 * timer stops once the loading ends or the page goes away.
 *
 * @param params Whether the page is loading, and after how long it is slow.
 * @returns Whether the loading is slow, and how to retry it.
 */
export function useSlowLoading({
  isLoading,
  delayMs = SLOW_LOADING_DELAY_MS,
}: UseSlowLoadingParams): SlowLoading {
  const queryClient = useQueryClient();
  const [attempt, setAttempt] = useState(0);
  const [isLate, setIsLate] = useState(false);
  const delay = readDelay(delayMs);

  useEffect(() => {
    if (!isLoading) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsLate(true);
    }, delay);
    return () => {
      clearTimeout(timer);
      setIsLate(false);
    };
  }, [attempt, delay, isLoading]);

  const retry = useCallback(() => {
    void queryClient.refetchQueries({ type: 'active' });
    setAttempt((current) => current + 1);
  }, [queryClient]);

  return { isSlow: isLoading && isLate, retry };
}
