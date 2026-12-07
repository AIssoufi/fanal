import { describe, expect, it } from 'vitest';

import { countComponents, formatComponentCount, formatUpdateDate, readStoryTitles } from './utils';

describe('formatUpdateDate', () => {
  it('writes the date in full, in the time zone of Paris', () => {
    expect(formatUpdateDate('2026-12-06T10:00:00Z')).toBe('6 décembre 2026');
    expect(formatUpdateDate('2026-12-06T23:30:00Z')).toBe('7 décembre 2026');
  });

  it.each([undefined, null, '', '  ', 'demain', 42, {}])('has no date for %j', (value) => {
    expect(formatUpdateDate(value)).toBeUndefined();
  });
});

describe('readStoryTitles', () => {
  it('reads the titles of the story files', () => {
    expect(
      readStoryTitles([{ title: 'Composants/Actions/Button' }, { title: 'Fondations/Logo' }]),
    ).toEqual(['Composants/Actions/Button', 'Fondations/Logo']);
  });

  it.each([
    ['a file without a title', {}],
    ['a title that is not a text', { title: 42 }],
    ['a missing export', undefined],
    ['an export that is not an object', 'Composants/Actions/Button'],
    ['a null export', null],
  ])('leaves %s out', (_case, module) => {
    expect(readStoryTitles([module])).toEqual([]);
  });
});

describe('countComponents', () => {
  it('adds up the components of the groups', () => {
    expect(
      countComponents([
        { name: 'Actions', firstTitle: '', components: ['Button', 'IconButton'] },
        { name: 'Navigation', firstTitle: '', components: ['NavItem'] },
        { name: 'Vide', firstTitle: '', components: [] },
      ]),
    ).toBe(3);
  });

  it('counts zero without groups', () => {
    expect(countComponents([])).toBe(0);
  });
});

describe('formatComponentCount', () => {
  it.each([
    [19, '19 composants'],
    [2, '2 composants'],
    [1, '1 composant'],
    [0, '0 composant'],
    [2.7, '2 composants'],
    [-3, '0 composant'],
    [Number.NaN, '0 composant'],
    [Number.POSITIVE_INFINITY, '0 composant'],
  ])('writes %s as %s', (count, text) => {
    expect(formatComponentCount(count)).toBe(text);
  });
});
