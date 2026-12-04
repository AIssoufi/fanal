import { describe, expect, it } from 'vitest';

import { readMockHashtagLimit } from './utils';

describe('readMockHashtagLimit', () => {
  it.each([
    [null, 20],
    ['6', 6],
    ['1', 1],
    ['100', 100],
  ])('reads %s as %s', (value, expected) => {
    expect(readMockHashtagLimit(value)).toBe(expected);
  });

  it.each(['0', '101', '-1', '2.5', 'six', ''])('refuses %j', (value) => {
    expect(readMockHashtagLimit(value)).toBeUndefined();
  });
});
