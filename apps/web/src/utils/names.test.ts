import { describe, expect, it } from 'vitest';

import { getFirstName } from './names';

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
