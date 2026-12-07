import { describe, expect, it } from 'vitest';

import { capitalize, formatCountInWords, joinWithAnd } from './frenchText';

describe('joinWithAnd', () => {
  it.each([
    [[], ''],
    [['24'], '24'],
    [['600', '700'], '600 et 700'],
    [['16', '20', '24'], '16, 20 et 24'],
  ])('joins %j', (items, sentence) => {
    expect(joinWithAnd(items)).toBe(sentence);
  });
});

describe('formatCountInWords', () => {
  const styles = { singular: 'style', plural: 'styles' };
  const families = { singular: 'famille', plural: 'familles', isFeminine: true };

  it('writes the counts of the Typographie page in words', () => {
    expect(formatCountInWords({ count: 2, ...families })).toBe('deux familles');
    expect(formatCountInWords({ count: 12, ...styles })).toBe('douze styles');
  });

  it('writes one thing in the singular, with its gender', () => {
    expect(formatCountInWords({ count: 1, ...families })).toBe('une famille');
    expect(formatCountInWords({ count: 1, ...styles })).toBe('un style');
  });

  it('writes zero and twenty in words, beyond in figures', () => {
    expect(formatCountInWords({ count: 0, ...styles })).toBe('zéro styles');
    expect(formatCountInWords({ count: 20, ...styles })).toBe('vingt styles');
    expect(formatCountInWords({ count: 36, ...styles })).toBe('36 styles');
  });

  it.each([-2, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'counts %s, which is not a whole number of zero or more, as zero',
    (count) => {
      expect(formatCountInWords({ count, ...styles })).toBe('zéro styles');
    },
  );
});

describe('capitalize', () => {
  it('puts the first letter in capitals', () => {
    expect(capitalize('deux familles')).toBe('Deux familles');
    expect(capitalize('écran')).toBe('Écran');
  });

  it('keeps an empty text empty', () => {
    expect(capitalize('')).toBe('');
  });
});
