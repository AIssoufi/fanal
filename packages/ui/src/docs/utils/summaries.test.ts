import { describe, expect, it } from 'vitest';

import { formatColorSummary, formatFrenchNumber, formatIconSummary } from './summaries';

describe('formatFrenchNumber', () => {
  it.each([
    [1.8, '1,8'],
    [24, '24'],
    [0, '0'],
    [-0.5, '-0,5'],
  ])('writes %s as %s', (value, text) => {
    expect(formatFrenchNumber(value)).toBe(text);
  });
});

describe('formatIconSummary', () => {
  it('sums up the icons as the SbWelcome mockup', () => {
    expect(formatIconSummary({ strokeWidth: 1.8, sizes: [16, 20, 24] })).toBe(
      'Trait de 1,8, en 16, 20 et 24 px.',
    );
  });

  it('writes a single size, or the stroke alone without sizes', () => {
    expect(formatIconSummary({ strokeWidth: 2, sizes: [24] })).toBe('Trait de 2, en 24 px.');
    expect(formatIconSummary({ strokeWidth: 1.8, sizes: [] })).toBe('Trait de 1,8.');
  });
});

describe('formatColorSummary', () => {
  it('sums up the colors as the SbWelcome mockup', () => {
    expect(formatColorSummary(36)).toBe('36 jetons, clair et sombre, avec leur usage.');
  });

  it('writes zero tokens', () => {
    expect(formatColorSummary(0)).toBe('0 jetons, clair et sombre, avec leur usage.');
  });
});
