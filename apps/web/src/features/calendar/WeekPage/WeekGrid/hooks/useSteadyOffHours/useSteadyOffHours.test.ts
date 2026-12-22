import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useSteadyOffHours, type UseSteadyOffHoursParams } from './useSteadyOffHours';

/** A week with one post before the hours, none held. */
const WEEK: UseSteadyOffHoursParams = {
  counts: { before: 1, after: 0 },
  pageKey: '2026-11-30',
  isHeld: false,
};

describe('useSteadyOffHours', () => {
  it('follows the posts until one is held, then keeps the rows to the end of the drag', () => {
    const { result, rerender } = renderHook(useSteadyOffHours, { initialProps: WEEK });
    const counts = { before: 0, after: 2 };

    rerender({ ...WEEK, isHeld: true });
    rerender({ ...WEEK, counts, isHeld: true });
    expect(result.current).toEqual({ before: 1, after: 0 });

    rerender({ ...WEEK, counts });
    expect(result.current).toEqual(counts);
  });

  it('takes the rows of the week turned to, then keeps them', () => {
    const { result, rerender } = renderHook(useSteadyOffHours, { initialProps: WEEK });
    const next = { counts: { before: 0, after: 1 }, pageKey: '2026-12-07', isHeld: true };

    rerender(next);
    expect(result.current).toEqual(next.counts);
    rerender({ ...next, counts: { before: 3, after: 3 } });

    expect(result.current).toEqual(next.counts);
  });
});
