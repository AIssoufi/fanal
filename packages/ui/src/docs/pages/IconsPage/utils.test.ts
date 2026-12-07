import { describe, expect, it } from 'vitest';

import { filterIconNames } from './utils';

/** Icons of the tests. */
const NAMES = ['chevronLeft', 'chevronRight', 'close', 'clock'];

describe('filterIconNames', () => {
  it('keeps the names that hold the search, in their order', () => {
    expect(filterIconNames({ names: NAMES, query: 'chevron' })).toEqual([
      'chevronLeft',
      'chevronRight',
    ]);
  });

  it('ignores the case and the spaces around the search', () => {
    expect(filterIconNames({ names: NAMES, query: '  CLO ' })).toEqual(['close', 'clock']);
  });

  it.each([undefined, '', '   '])('keeps every name for the search %j', (query) => {
    expect(filterIconNames({ names: NAMES, query })).toEqual(NAMES);
  });

  it('keeps nothing when no name matches, or without names', () => {
    expect(filterIconNames({ names: NAMES, query: 'rocket' })).toEqual([]);
    expect(filterIconNames({ names: [], query: 'close' })).toEqual([]);
  });
});
