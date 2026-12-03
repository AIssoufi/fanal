import { useEffect, useRef } from 'react';

import { TOAST_DURATION_MS } from '../../../../constants';

/** Parameters of {@link useDismissTimer}. */
export interface UseDismissTimerParams {
  /**
   * Whether the time runs: false for a toast that waits for an action, or while the user points
   * at the toast or has the focus in it.
   */
  isRunning?: boolean;
  /** Takes the toast away once the time is over. The latest one given is called. */
  onDismiss?: () => void;
}

/**
 * Takes a toast away {@link TOAST_DURATION_MS} after it shows. A pause starts the time again in
 * full, so the user gets the whole delay to read the toast after pointing away from it.
 *
 * @param params Whether the time runs, and the way to take the toast away.
 */
export function useDismissTimer({ isRunning = true, onDismiss }: UseDismissTimerParams): void {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onDismissRef.current?.();
    }, TOAST_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isRunning]);
}
