import { describe, expect, it } from 'vitest';

import { isAriaDisabled } from './utils';

describe('isAriaDisabled', () => {
  it.each([
    [true, true],
    ['true', true],
    [false, false],
    ['false', false],
    [undefined, false],
  ] as const)('reads %s as %s', (value, expected) => {
    expect(isAriaDisabled(value)).toBe(expected);
  });
});
