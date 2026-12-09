import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COPY_FEEDBACK_DURATION_MS } from '../../constants';
import { writeToClipboard } from '../../utils/clipboard';
import { useClipboardCopy } from './useClipboardCopy';

vi.mock('../../utils/clipboard', () => ({ writeToClipboard: vi.fn() }));

/** A copy that the test settles. */
function pendingCopy() {
  let settle: (isWritten: boolean) => void = () => undefined;
  vi.mocked(writeToClipboard).mockReturnValueOnce(
    new Promise((resolve) => {
      settle = resolve;
    }),
  );
  return {
    settle: (isWritten: boolean) => {
      settle(isWritten);
    },
  };
}

/**
 * Lets the clock run for a while.
 *
 * @param ms How long, in milliseconds.
 */
function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(writeToClipboard).mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(writeToClipboard).mockReset();
});

describe('useClipboardCopy', () => {
  it('copies the text, then confirms the copy for two seconds', async () => {
    const { result } = renderHook(() => useClipboardCopy());
    expect(result.current.status).toBe('idle');

    let isWritten = false;
    await act(async () => {
      isWritten = await result.current.copy('<Button />');
    });

    expect(isWritten).toBe(true);
    expect(writeToClipboard).toHaveBeenCalledExactlyOnceWith('<Button />');
    expect(result.current.status).toBe('copied');
    wait(COPY_FEEDBACK_DURATION_MS - 1);
    expect(result.current.status).toBe('copied');
    wait(1);
    expect(result.current.status).toBe('idle');
  });

  it('tells a refused copy for two seconds', async () => {
    vi.mocked(writeToClipboard).mockResolvedValue(false);
    const { result } = renderHook(() => useClipboardCopy());

    let isWritten = true;
    await act(async () => {
      isWritten = await result.current.copy('code');
    });

    expect(isWritten).toBe(false);
    expect(result.current.status).toBe('failed');
    wait(COPY_FEEDBACK_DURATION_MS - 1);
    expect(result.current.status).toBe('failed');
    wait(1);
    expect(result.current.status).toBe('idle');
  });

  it('tells the outcome for the time it is given', async () => {
    const { result } = renderHook(() => useClipboardCopy({ feedbackMs: 500 }));

    await act(async () => {
      await result.current.copy('code');
    });
    wait(499);
    expect(result.current.status).toBe('copied');
    wait(1);

    expect(result.current.status).toBe('idle');
  });

  it.each([
    ['a copy that succeeds after a refused one', [false, true], 'copied'],
    ['a refused copy after one that succeeded', [true, false], 'failed'],
    ['a copy that succeeds after another', [true, true], 'copied'],
    ['a refused copy after another', [false, false], 'failed'],
  ] as const)(
    'replaces the outcome and restarts the two seconds for %s',
    async (_case, outcomes, status) => {
      const [first, second] = outcomes;
      vi.mocked(writeToClipboard).mockResolvedValueOnce(first).mockResolvedValueOnce(second);
      const { result } = renderHook(() => useClipboardCopy());
      await act(async () => {
        await result.current.copy('code');
      });
      wait(COPY_FEEDBACK_DURATION_MS - 500);

      await act(async () => {
        await result.current.copy('code');
      });
      wait(COPY_FEEDBACK_DURATION_MS - 1);

      expect(result.current.status).toBe(status);
      expect(vi.getTimerCount()).toBe(1);
      wait(1);
      expect(result.current.status).toBe('idle');
    },
  );

  it.each([
    ['succeeded', true],
    ['was refused', false],
  ])('clears its timer once unmounted, after a copy that %s', async (_case, isWritten) => {
    vi.mocked(writeToClipboard).mockResolvedValue(isWritten);
    const { result, unmount } = renderHook(() => useClipboardCopy());
    await act(async () => {
      await result.current.copy('code');
    });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['succeeds', true],
    ['is refused', false],
  ])('starts no timer for a copy that %s after the unmount', async (_case, isWritten) => {
    const copy = pendingCopy();
    const { result, unmount } = renderHook(() => useClipboardCopy());
    const copying = result.current.copy('code');

    unmount();
    copy.settle(isWritten);

    await expect(copying).resolves.toBe(isWritten);
    expect(vi.getTimerCount()).toBe(0);
  });
});
