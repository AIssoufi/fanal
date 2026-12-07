import { describe, expect, it } from 'vitest';

import { COLOR_GROUPS } from '../pages/ColorsPage/constants';
import { COLOR_TOKENS, type ThemedToken } from '../tokenSource';
import { findColorGroup, groupColorTokens, startsWithWord } from './colorGroups';

/**
 * Builds a color token for the tests.
 *
 * @param name Token name.
 * @returns The token.
 */
function colorToken(name: string): ThemedToken {
  return { name, value: { light: '#FFFFFF', dark: '#000000' }, usage: '' };
}

/** Groups of the tests. */
const GROUPS = [
  { title: 'Surfaces', prefixes: ['surface'] },
  { title: 'Navigation', prefixes: ['nav', 'on-nav'] },
];

describe('startsWithWord', () => {
  it.each([
    ['nav', 'nav', true],
    ['on-nav-muted', 'on-nav', true],
    ['on-navy', 'on-nav', false],
    ['draft-border', 'border', false],
    ['', 'nav', false],
  ])('%j starts with %j: %s', (name, prefix, starts) => {
    expect(startsWithWord({ name, prefix })).toBe(starts);
  });
});

describe('findColorGroup', () => {
  it('finds the first group that holds a prefix of the name', () => {
    expect(findColorGroup({ name: 'on-nav-muted', groups: GROUPS })).toBe('Navigation');
  });

  it('finds no group for an unknown name, or without groups', () => {
    expect(findColorGroup({ name: 'signal', groups: GROUPS })).toBeUndefined();
    expect(findColorGroup({ name: 'nav', groups: [] })).toBeUndefined();
  });
});

describe('groupColorTokens', () => {
  it('sorts the tokens into their groups, in their order', () => {
    const groups = groupColorTokens({
      tokens: [colorToken('nav'), colorToken('surface'), colorToken('on-nav')],
      groups: GROUPS,
    });

    expect(groups.map(({ title, tokens }) => [title, tokens.map(({ name }) => name)])).toEqual([
      ['Surfaces', ['surface']],
      ['Navigation', ['nav', 'on-nav']],
    ]);
  });

  it('files a token of no group in the first one, and leaves empty groups out', () => {
    const groups = groupColorTokens({ tokens: [colorToken('signal')], groups: GROUPS });

    expect(groups).toEqual([{ title: 'Surfaces', tokens: [colorToken('signal')] }]);
  });

  it('has no group without groups or tokens', () => {
    expect(groupColorTokens({ tokens: [colorToken('nav')], groups: [] })).toEqual([]);
    expect(groupColorTokens({ tokens: [], groups: GROUPS })).toEqual([]);
  });

  it('files every token of tokens.json as the SbColors mockup does', () => {
    const groups = groupColorTokens({ tokens: COLOR_TOKENS, groups: COLOR_GROUPS });

    expect(groups.map(({ title, tokens }) => [title, tokens.map(({ name }) => name)])).toEqual([
      [
        'Surfaces et bordures',
        ['ground', 'surface', 'surface-muted', 'surface-sunken', 'border', 'border-strong'],
      ],
      ['Texte', ['ink', 'ink-soft', 'ink-muted']],
      ['Accent', ['accent', 'accent-strong', 'on-accent', 'accent-tint', 'on-accent-tint']],
      ['Navigation', ['nav', 'nav-raised', 'nav-active', 'on-nav', 'on-nav-muted']],
      ['Signal', ['signal', 'on-signal']],
      [
        'États',
        [
          'danger',
          'danger-tint',
          'danger-strong',
          'on-danger-strong',
          'danger-border',
          'warning',
          'warning-tint',
          'on-warning-tint',
          'draft-border',
        ],
      ],
      [
        'Réseaux',
        ['net-facebook', 'net-linkedin', 'net-youtube', 'net-tiktok', 'net-x', 'on-network'],
      ],
    ]);
  });

  it('names every token of tokens.json in a group, so none falls back to the first one', () => {
    const unfiled = COLOR_TOKENS.filter(
      ({ name }) => findColorGroup({ name, groups: COLOR_GROUPS }) === undefined,
    );

    expect(unfiled).toEqual([]);
  });
});
