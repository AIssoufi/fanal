import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { getMonthStart } from '../../utils/month';
import { getWeekStart } from '../../utils/week';
import { useTurnedPage, type UseTurnedPageParams } from './useTurnedPage';

/** Day of the page of the tests. */
const DAY = '2026-12-03';

/**
 * Renders the hook on the day of the page.
 *
 * @param getPageKey What tells a page from the others; its month by default.
 * @returns The hook, and the function that visits another day.
 */
function renderTurnedPage(getPageKey: UseTurnedPageParams['getPageKey'] = getMonthStart) {
  const visit = vi.fn<(day: string) => Promise<void>>(() => Promise.resolve());
  const view = renderHook(({ day }: { day: string }) => useTurnedPage({ day, getPageKey }), {
    initialProps: { day: DAY },
  });
  return { ...view, visit };
}

describe('useTurnedPage', () => {
  it('shows the month turned to, then that of the page again, without a visit', () => {
    const { result, visit } = renderTurnedPage();
    expect(result.current.shownDay).toBe(DAY);

    act(() => {
      result.current.turnTo('2027-01-01');
    });
    expect(result.current.shownDay).toBe('2027-01-01');
    act(() => {
      result.current.putBack();
    });

    expect(result.current.shownDay).toBe(DAY);
    expect(visit).not.toHaveBeenCalled();
  });

  it('visits the month kept, which shows meanwhile', async () => {
    const { result, rerender, visit } = renderTurnedPage();
    act(() => {
      result.current.turnTo('2027-01-01');
    });

    await act(async () => {
      result.current.keep(visit);
      expect(result.current.shownDay).toBe('2027-01-01');
      rerender({ day: '2027-01-01' });
      await Promise.resolve();
    });
    expect(visit).toHaveBeenCalledExactlyOnceWith('2027-01-01');
    expect(result.current.shownDay).toBe('2027-01-01');

    rerender({ day: DAY });
    expect(result.current.shownDay).toBe(DAY);
  });

  it('visits nothing when the month is that of the page, turned back to or never left', () => {
    const { result, visit } = renderTurnedPage();

    act(() => {
      result.current.keep(visit);
    });
    act(() => {
      result.current.turnTo('2026-12-01');
    });
    act(() => {
      result.current.keep(visit);
    });

    expect(visit).not.toHaveBeenCalled();
    expect(result.current.shownDay).toBe(DAY);
  });

  it('follows the page when it goes elsewhere', () => {
    const { result, rerender } = renderTurnedPage();
    act(() => {
      result.current.turnTo('2027-01-01');
    });

    rerender({ day: '2026-10-01' });

    expect(result.current.shownDay).toBe('2026-10-01');
  });

  it('tells the weeks apart, even in the same month', () => {
    const { result, visit } = renderTurnedPage(getWeekStart);

    act(() => {
      result.current.turnTo('2026-12-06');
    });
    act(() => {
      result.current.keep(visit);
    });
    expect(visit).not.toHaveBeenCalled();
    act(() => {
      result.current.turnTo('2026-12-07');
    });
    act(() => {
      result.current.keep(visit);
    });

    expect(visit).toHaveBeenCalledExactlyOnceWith('2026-12-07');
  });
});
