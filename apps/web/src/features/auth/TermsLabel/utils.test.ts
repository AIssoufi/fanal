import { describe, expect, it } from 'vitest';

import { getNewTabLinkName } from './utils';

describe('getNewTabLinkName', () => {
  it('ends the text of the link with the hint', () => {
    expect(getNewTabLinkName('conditions d’utilisation')).toBe(
      'conditions d’utilisation (nouvel onglet)',
    );
  });

  it('trims the text before the hint', () => {
    expect(getNewTabLinkName('  politique de confidentialité ')).toBe(
      'politique de confidentialité (nouvel onglet)',
    );
  });

  it.each([undefined, '', '   '])('leaves the hint alone for the text %j', (text) => {
    expect(getNewTabLinkName(text)).toBe('(nouvel onglet)');
  });
});
