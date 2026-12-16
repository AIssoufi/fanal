import { describe, expect, it, vi } from 'vitest';

import { runWithRetries } from './retry.ts';

/**
 * Makes an action that fails a given number of times, then succeeds.
 *
 * @param failures - Failed tries before the first success.
 */
function failingAction(failures: number): () => void {
  let calls = 0;
  return () => {
    calls += 1;
    if (calls <= failures) {
      throw new Error(`failure ${String(calls)}`);
    }
  };
}

describe('runWithRetries', () => {
  it('runs the action once when it succeeds', async () => {
    const action = vi.fn();

    await runWithRetries({ attempts: 3, delayMs: 0, action });

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('tries again until a try succeeds', async () => {
    const action = vi.fn(failingAction(2));
    const onRetry = vi.fn();

    await runWithRetries({ attempts: 3, delayMs: 0, action, onRetry });

    expect(action).toHaveBeenCalledTimes(3);
    expect(onRetry.mock.calls).toEqual([[1], [2]]);
  });

  it('throws the error of the last try when every try fails', async () => {
    const action = vi.fn(failingAction(5));

    await expect(runWithRetries({ attempts: 3, delayMs: 0, action })).rejects.toThrow('failure 3');
    expect(action).toHaveBeenCalledTimes(3);
  });

  it('waits the delay between two tries', async () => {
    vi.useFakeTimers();
    try {
      const action = vi.fn(failingAction(1));
      const done = runWithRetries({ attempts: 2, delayMs: 20_000, action });

      await vi.advanceTimersByTimeAsync(19_999);
      expect(action).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      await done;
      expect(action).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([0, -2, Number.NaN, Number.POSITIVE_INFINITY])(
    'tries once when the number of tries is %s',
    async (attempts) => {
      const action = vi.fn(failingAction(1));

      await expect(runWithRetries({ attempts, delayMs: 0, action })).rejects.toThrow('failure 1');
      expect(action).toHaveBeenCalledTimes(1);
    },
  );

  it('rounds a fractional number of tries down', async () => {
    const action = vi.fn(failingAction(5));

    await expect(runWithRetries({ attempts: 2.9, delayMs: 0, action })).rejects.toThrow(
      'failure 2',
    );
  });

  it.each([-5, Number.NaN])('waits no time for a delay of %s', async (delayMs) => {
    const action = vi.fn(failingAction(1));

    await runWithRetries({ attempts: 2, delayMs, action });

    expect(action).toHaveBeenCalledTimes(2);
  });
});
