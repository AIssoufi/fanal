import { describe, expect, it } from 'vitest';

import { getInitials } from './utils';

describe('getInitials', () => {
  it.each([
    ['Maison Lumen', 'ML'],
    ['Camille Roux', 'CR'],
    ['  camille   roux ', 'CR'],
    ['Élise', 'É'],
    ['Anne Marie Dupont', 'AM'],
  ])('takes the initials of %j', (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });

  it.each([undefined, null, '', '   ', 42])('gives an empty string for %j', (name) => {
    expect(getInitials(name)).toBe('');
  });
});
