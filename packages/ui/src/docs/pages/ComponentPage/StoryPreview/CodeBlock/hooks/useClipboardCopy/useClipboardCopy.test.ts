import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COPIED_DURATION_MS } from '../../constants';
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
    expect(result.current.isCopied).toBe(false);

    let isWritten = false;
    await act(async () => {
      isWritten = await result.current.copy('<Button />');
    });

    expect(isWritten).toBe(true);
    expect(writeToClipboard).toHaveBeenCalledExactlyOnceWith('<Button />');
    expect(result.current.isCopied).toBe(true);
    act(() => {
      vi.advanceTimersByTime(COPIED_DURATION_MS - 1);
    });
    expect(result.current.isCopied).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.isCopied).toBe(false);
  });

  it('confirms for the time it is given', async () => {
    const { result } = renderHook(() => useClipboardCopy({ confirmationMs: 500 }));

    await act(async () => {
      await result.current.copy('code');
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.isCopied).toBe(false);
  });

  it('confirms nothing when the browser refuses the copy', async () => {
    vi.mocked(writeToClipboard).mockResolvedValue(false);
    const { result } = renderHook(() => useClipboardCopy());

    let isWritten = true;
    await act(async () => {
      isWritten = await result.current.copy('code');
    });

    expect(isWritten).toBe(false);
    expect(result.current.isCopied).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('restarts the two seconds at each copy', async () => {
    const { result } = renderHook(() => useClipboardCopy());
    await act(async () => {
      await result.current.copy('code');
    });
    act(() => {
      vi.advanceTimersByTime(COPIED_DURATION_MS - 500);
    });

    await act(async () => {
      await result.current.copy('code');
    });
    act(() => {
      vi.advanceTimersByTime(COPIED_DURATION_MS - 1);
    });

    expect(result.current.isCopied).toBe(true);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('clears its timer once unmounted', async () => {
    const { result, unmount } = renderHook(() => useClipboardCopy());
    await act(async () => {
      await result.current.copy('code');
    });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts no timer for a copy that ends after the unmount', async () => {
    const copy = pendingCopy();
    const { result, unmount } = renderHook(() => useClipboardCopy());
    const copying = result.current.copy('code');

    unmount();
    copy.settle(true);

    await expect(copying).resolves.toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
