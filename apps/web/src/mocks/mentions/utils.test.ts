import { describe, expect, it } from 'vitest';

import { MOCK_MENTIONS } from './constants';
import { foldMentionText, readMockMentionSearch, searchMockMentions } from './utils';

/**
 * Builds the parameters of an address.
 *
 * @param values Parameters and their values.
 * @returns The parameters.
 */
function paramsOf(values: Record<string, string>): URLSearchParams {
  return new URLSearchParams(values);
}

describe('foldMentionText', () => {
  it.each([
    ['Élodie Garnier', 'elodie garnier'],
    ['ÇA', 'ca'],
    ['', ''],
  ])('folds %j into %j', (text, folded) => {
    expect(foldMentionText(text)).toBe(folded);
  });
});

describe('readMockMentionSearch', () => {
  it('reads a blank search and the default limit without parameters', () => {
    expect(readMockMentionSearch(paramsOf({}))).toEqual({ query: '', limit: 20 });
  });

  it('reads the search without its outer blanks, with the default limit', () => {
    expect(readMockMentionSearch(paramsOf({ q: ' garnier  ' }))).toEqual({
      query: 'garnier',
      limit: 20,
    });
  });

  it('reads the search without its outer blanks, and the limit', () => {
    expect(readMockMentionSearch(paramsOf({ q: '  lyon ', limit: '6' }))).toEqual({
      query: 'lyon',
      limit: 6,
    });
  });

  it.each(['1', '100'])('takes the limit %s', (limit) => {
    expect(readMockMentionSearch(paramsOf({ limit }))?.limit).toBe(Number(limit));
  });

  it.each(['0', '101', 'six', '-1', '2.5', ''])('refuses the limit %j', (limit) => {
    expect(readMockMentionSearch(paramsOf({ limit }))).toBeUndefined();
  });

  it('takes a search of 100 characters and refuses one of 101', () => {
    expect(readMockMentionSearch(paramsOf({ q: 'a'.repeat(100) }))?.query).toHaveLength(100);
    expect(readMockMentionSearch(paramsOf({ q: 'a'.repeat(101) }))).toBeUndefined();
  });
});

describe('searchMockMentions', () => {
  it('gives every account up to the limit for a blank search', () => {
    expect(searchMockMentions({ query: '', limit: 20 })).toEqual(MOCK_MENTIONS);
    expect(searchMockMentions({ query: '', limit: 1 })).toEqual(MOCK_MENTIONS.slice(0, 1));
  });

  it.each(['lyon', 'LYON', '@ville', 'de lyon', 'villedelyon'])(
    'finds Ville de Lyon by %j',
    (query) => {
      expect(searchMockMentions({ query, limit: 20 }).map(({ handle }) => handle)).toEqual([
        '@villedelyon',
      ]);
    },
  );

  it('finds whatever the accents, and nothing for an unknown name', () => {
    expect(searchMockMentions({ query: 'VÉRRIERS', limit: 20 })).toEqual([MOCK_MENTIONS[0]]);
    expect(searchMockMentions({ query: 'Inconnu', limit: 20 })).toEqual([]);
  });
});
