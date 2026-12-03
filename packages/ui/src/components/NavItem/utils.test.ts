import { describe, expect, it } from 'vitest';

import { isDisplayableCount } from './utils';

describe('isDisplayableCount', () => {
  it.each([0, 1, 4, 120])('shows %j', (count) => {
    expect(isDisplayableCount(count)).toBe(true);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '4', undefined, null])(
    'hides %j',
    (count) => {
      expect(isDisplayableCount(count)).toBe(false);
    },
  );
});
