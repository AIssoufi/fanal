/**
 * Waits a number of milliseconds, with the global timer that test fake timers control.
 *
 * @param delayMs - Time to wait.
 * @returns Once the time has passed.
 */
function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

/** Parameters of {@link runWithRetries}. */
export interface RunWithRetriesParams {
  /** Tries in all, the first one included; below 1 or not finite counts as 1. */
  attempts: number;
  /** Wait between two tries, in milliseconds; below 0 or not finite counts as 0. */
  delayMs: number;
  /** Work to try; a thrown error is a failed try. */
  action: () => void;
  /** Called after each failed try that another one follows, with its number from 1. */
  onRetry?: (failedAttempt: number) => void;
}

/**
 * Runs an action until it succeeds, waiting between the tries.
 *
 * @returns Once a try succeeds.
 * @throws {unknown} The error of the last try when every try fails.
 * @example await runWithRetries({ attempts: 3, delayMs: 20_000, action: () => install() })
 */
export async function runWithRetries({
  attempts,
  delayMs,
  action,
  onRetry,
}: RunWithRetriesParams): Promise<void> {
  const totalAttempts = Number.isFinite(attempts) ? Math.max(1, Math.floor(attempts)) : 1;
  const waitMs = Number.isFinite(delayMs) ? Math.max(0, delayMs) : 0;

  for (let attempt = 1; ; attempt += 1) {
    try {
      action();
      return;
    } catch (error) {
      const isLastAttempt = attempt >= totalAttempts;
      if (isLastAttempt) {
        throw error;
      }
      onRetry?.(attempt);
      await wait(waitMs);
    }
  }
}
