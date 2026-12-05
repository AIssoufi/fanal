import { describe, expect, it } from 'vitest';

import { formatAccountsHint, formatCount, formatInteractionCount, formatRate } from './figures';

describe('formatCount', () => {
  it('writes the thousands apart, with a narrow no-break space', () => {
    expect(formatCount(52_400)).toBe('52\u202f400');
    expect(formatCount(540)).toBe('540');
    expect(formatCount(0)).toBe('0');
  });

  it.each([undefined, null, Number.NaN, -3, Number.POSITIVE_INFINITY])(
    'writes 0 for %s',
    (value) => {
      expect(formatCount(value)).toBe('0');
    },
  );
});

describe('formatRate', () => {
  it('writes interactions ÷ impressions with one figure after the comma', () => {
    expect(formatRate({ interactions: 2310, impressions: 52_400 })).toBe('4,4 %');
    expect(formatRate({ interactions: 762, impressions: 14_672 })).toBe('5,2 %');
    expect(formatRate({ interactions: 1, impressions: 1 })).toBe('100,0 %');
  });

  it.each([
    [0, 0],
    [12, 0],
    [12, undefined],
    [undefined, 100],
    [Number.NaN, 100],
    [-1, 100],
    [5, -100],
  ])('writes 0 %% for %s interactions out of %s impressions', (interactions, impressions) => {
    expect(formatRate({ interactions, impressions })).toBe('0 %');
  });
});

describe('formatInteractionCount', () => {
  it('counts the interactions, in the plural from two', () => {
    expect(formatInteractionCount(693).replace(/\s/gu, ' ')).toBe('693 interactions');
    expect(formatInteractionCount(2020).replace(/\s/gu, ' ')).toBe('2 020 interactions');
    expect(formatInteractionCount(1)).toBe('1 interaction');
    expect(formatInteractionCount(0)).toBe('0 interaction');
  });

  it.each([undefined, null, Number.NaN, -2])('writes no interaction for %s', (interactions) => {
    expect(formatInteractionCount(interactions)).toBe('0 interaction');
  });
});

describe('formatAccountsHint', () => {
  it('counts the accounts, in the plural from two', () => {
    expect(formatAccountsHint(5)).toBe('sur 5 comptes');
    expect(formatAccountsHint(1)).toBe('sur 1 compte');
    expect(formatAccountsHint(0)).toBe('sur 0 compte');
  });

  it.each([undefined, null, Number.NaN, -2])('writes no account for %s', (accounts) => {
    expect(formatAccountsHint(accounts)).toBe('sur 0 compte');
  });
});
