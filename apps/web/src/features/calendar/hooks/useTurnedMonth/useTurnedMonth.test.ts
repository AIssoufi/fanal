import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useTurnedMonth, type UseTurnedMonthParams } from './useTurnedMonth';

/** Day of the page of the tests. */
const DAY = '2026-12-03';

/**
 * Renders the hook on the day of the page.
 *
 * @returns The hook, and the function that visits another day.
 */
function renderTurnedMonth() {
  const onKeep = vi.fn<UseTurnedMonthParams['onKeep']>(() => Promise.resolve());
  const view = renderHook(({ day }: { day: string }) => useTurnedMonth({ day, onKeep }), {
    initialProps: { day: DAY },
  });
  return { ...view, onKeep };
}

describe('useTurnedMonth', () => {
  it('shows the month turned to, then that of the page again, without a visit', () => {
    const { result, onKeep } = renderTurnedMonth();
    expect(result.current.shownDay).toBe(DAY);

    act(() => {
      result.current.turnTo('2027-01-01');
    });
    expect(result.current.shownDay).toBe('2027-01-01');
    act(() => {
      result.current.putBack();
    });

    expect(result.current.shownDay).toBe(DAY);
    expect(onKeep).not.toHaveBeenCalled();
  });

  it('visits the month kept, which shows meanwhile', async () => {
    const { result, rerender, onKeep } = renderTurnedMonth();
    act(() => {
      result.current.turnTo('2027-01-01');
    });

    await act(async () => {
      result.current.keep();
      expect(result.current.shownDay).toBe('2027-01-01');
      rerender({ day: '2027-01-01' });
      await Promise.resolve();
    });
    expect(onKeep).toHaveBeenCalledExactlyOnceWith('2027-01-01');
    expect(result.current.shownDay).toBe('2027-01-01');

    rerender({ day: DAY });
    expect(result.current.shownDay).toBe(DAY);
  });

  it('visits nothing when the month is that of the page, turned back to or never left', () => {
    const { result, onKeep } = renderTurnedMonth();

    act(() => {
      result.current.keep();
    });
    act(() => {
      result.current.turnTo('2026-12-01');
    });
    act(() => {
      result.current.keep();
    });

    expect(onKeep).not.toHaveBeenCalled();
    expect(result.current.shownDay).toBe(DAY);
  });

  it('follows the page when it goes elsewhere', () => {
    const { result, rerender } = renderTurnedMonth();
    act(() => {
      result.current.turnTo('2027-01-01');
    });

    rerender({ day: '2026-10-01' });

    expect(result.current.shownDay).toBe('2026-10-01');
  });
});
