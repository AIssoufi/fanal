import { describe, expect, it } from 'vitest';

import { getCardHeadingTag, isCardHeadingLevel } from './utils';

describe('isCardHeadingLevel', () => {
  it.each([2, 3])('accepts %j', (level) => {
    expect(isCardHeadingLevel(level)).toBe(true);
  });

  it.each([1, 4, 2.5, '2', Number.NaN, undefined, null])('rejects %j', (level) => {
    expect(isCardHeadingLevel(level)).toBe(false);
  });
});

describe('getCardHeadingTag', () => {
  it('gives the heading of each supported level', () => {
    expect(getCardHeadingTag(2)).toBe('h2');
    expect(getCardHeadingTag(3)).toBe('h3');
  });

  it.each([undefined, 1, 4, '3', Number.NaN])('falls back to h2 for the level %j', (level) => {
    expect(getCardHeadingTag(level)).toBe('h2');
  });
});
