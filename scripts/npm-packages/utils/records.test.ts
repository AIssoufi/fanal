import { describe, expect, it } from 'vitest';

import { isRecord } from './records.ts';

describe('isRecord', () => {
  it.each([
    ['an empty object', {}],
    ['an object with fields', { versions: { '0.2.0': {} } }],
    ['an object without prototype', Object.create(null) as object],
  ])('accepts %s', (_label, value) => {
    expect(isRecord(value)).toBe(true);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an array', []],
    ['a string', 'versions'],
    ['a number', 0],
    ['a boolean', true],
  ])('refuses %s', (_label, value) => {
    expect(isRecord(value)).toBe(false);
  });
});
