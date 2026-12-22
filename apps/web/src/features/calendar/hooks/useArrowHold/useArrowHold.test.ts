import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ArrowDirection } from '../../types';
import { useArrowHold } from './useArrowHold';

/**
 * Holds a post over an arrow.
 *
 * @param initial The arrow, if any.
 * @returns The function that turns the page, and how to change the arrow.
 */
function hold(initial: ArrowDirection | undefined) {
  const onTurn = vi.fn<(arrow: ArrowDirection) => void>();
  const { rerender, unmount } = renderHook(
    ({ arrow }: { arrow: ArrowDirection | undefined }) => {
      useArrowHold({ arrow, onTurn });
    },
    { initialProps: { arrow: initial } },
  );
  return { onTurn, rerender, unmount };
}

describe('useArrowHold', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns the page after 600 ms, then every 900 ms', () => {
    const { onTurn } = hold('next');

    vi.advanceTimersByTime(599);
    expect(onTurn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onTurn).toHaveBeenCalledExactlyOnceWith('next');
    vi.advanceTimersByTime(899);
    expect(onTurn).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1);
    expect(onTurn).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(900);
    expect(onTurn).toHaveBeenCalledTimes(3);
  });

  it('starts the wait again once the post left the arrow', () => {
    const { onTurn, rerender } = hold('next');

    vi.advanceTimersByTime(500);
    rerender({ arrow: undefined });
    vi.advanceTimersByTime(2000);
    expect(onTurn).not.toHaveBeenCalled();
    rerender({ arrow: 'previous' });
    vi.advanceTimersByTime(599);
    expect(onTurn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(onTurn).toHaveBeenCalledExactlyOnceWith('previous');
  });

  it('turns nothing without an arrow, nor once the page is gone', () => {
    const { onTurn, unmount } = hold(undefined);
    vi.advanceTimersByTime(2000);
    unmount();

    const gone = hold('next');
    gone.unmount();
    vi.advanceTimersByTime(2000);

    expect(onTurn).not.toHaveBeenCalled();
    expect(gone.onTurn).not.toHaveBeenCalled();
  });
});
