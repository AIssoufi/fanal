import { describe, expect, it } from 'vitest';

import { parseStatsSearch, toStatsPeriod, toStatsSearch } from './stats';

describe('parseStatsSearch', () => {
  it.each(['7j', '30j', '90j'])('keeps the period %s', (periode) => {
    expect(parseStatsSearch({ periode })).toEqual({ periode });
  });

  it.each([
    ['the period of the API', '7d'],
    ['an unknown period', '1an'],
    ['an empty value', ''],
    ['a number', 7],
    ['a list', ['7j']],
    ['nothing', undefined],
  ])('leaves out %s', (_label, periode) => {
    expect(parseStatsSearch({ periode })).toEqual({});
  });

  it('leaves out the other parameters', () => {
    expect(parseStatsSearch({ periode: '90j', vue: 'semaine' })).toEqual({ periode: '90j' });
  });
});

describe('toStatsPeriod', () => {
  it.each([
    ['7j', '7d'],
    ['30j', '30d'],
    ['90j', '90d'],
  ] as const)('reads %s as %s', (periode, period) => {
    expect(toStatsPeriod({ periode })).toBe(period);
  });

  it('gives the 30 days without a period', () => {
    expect(toStatsPeriod({})).toBe('30d');
  });
});

describe('toStatsSearch', () => {
  it.each([
    ['7d', '7j'],
    ['30d', '30j'],
    ['90d', '90j'],
  ] as const)('writes %s as %s', (period, periode) => {
    expect(toStatsSearch(period)).toEqual({ periode });
    expect(toStatsPeriod(toStatsSearch(period))).toBe(period);
  });
});
