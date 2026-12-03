import { useEffect, useRef } from 'react';

import { AUTO_RETRY_DELAY_MS } from '../../constants';

/** Parameters of {@link useAutoRetry}. */
export interface UseAutoRetryParams {
  /** Tries that failed since the page showed. Nothing is planned before the first one. */
  failedAttempts?: number;
  /** Tries again. The latest one given is called. */
  onRetry?: () => void;
}

/**
 * Tries again by itself {@link AUTO_RETRY_DELAY_MS} after a try failed, as the server error page
 * announces it. The planned try is dropped when the page goes away or when another try fails,
 * which plans the next one.
 *
 * @param params The failed tries and the way to try again.
 */
export function useAutoRetry({ failedAttempts = 0, onRetry }: UseAutoRetryParams): void {
  const onRetryRef = useRef(onRetry);

  useEffect(() => {
    onRetryRef.current = onRetry;
  });

  const hasFailedAttempt = Number.isInteger(failedAttempts) && failedAttempts > 0;

  useEffect(() => {
    if (!hasFailedAttempt) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onRetryRef.current?.();
    }, AUTO_RETRY_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [hasFailedAttempt, failedAttempts]);
}
