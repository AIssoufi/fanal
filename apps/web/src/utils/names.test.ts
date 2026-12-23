import { describe, expect, it } from 'vitest';

import { getFirstName, nameMember, nameMemberInSentence } from './names';

describe('getFirstName', () => {
  it.each([
    ['Hugo Martin', 'Hugo'],
    ['  Léa   Moreau ', 'Léa'],
    ['Inès', 'Inès'],
    ['Jean-Paul Garnier', 'Jean-Paul'],
    ['Camille\tRoux', 'Camille'],
  ])('takes %j as %j', (name, first) => {
    expect(getFirstName(name)).toBe(first);
  });

  it.each([[undefined], [null], [''], ['   '], [42], [{ name: 'Hugo' }]])(
    'gives none for %j',
    (name) => {
      expect(getFirstName(name as string | undefined)).toBeUndefined();
    },
  );
});

describe('nameMember and nameMemberInSentence', () => {
  it('give the full name, trimmed', () => {
    expect(nameMember(' Hugo Martin ')).toBe('Hugo Martin');
    expect(nameMemberInSentence(' Hugo Martin ')).toBe('Hugo Martin');
  });

  it.each([[undefined], [null], [''], ['   '], [42]])(
    'call a member without a name, %j, a former member',
    (name) => {
      expect(nameMember(name as string | undefined)).toBe('Un ancien membre');
      expect(nameMemberInSentence(name as string | undefined)).toBe('un ancien membre');
    },
  );
});
