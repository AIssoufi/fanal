import { describe, expect, it } from 'vitest';

import { RADIUS_TOKENS, SPACING_TOKENS } from '../tokenSource';
import {
  familyName,
  formatSpacingSummary,
  formatTypeStyleMeta,
  formatVarsPath,
  listFontWeights,
  pixelRange,
  pixelsOf,
  toCamelCase,
} from './tokens';

describe('toCamelCase', () => {
  it.each([
    ['ground', 'ground'],
    ['surface-muted', 'surfaceMuted'],
    ['on-accent-tint', 'onAccentTint'],
    ['net-x', 'netX'],
    ['radius-2xl', 'radius2xl'],
  ])('turns %s into %s', (name, key) => {
    expect(toCamelCase(name)).toBe(key);
  });

  it('keeps an empty name empty, and skips doubled separators', () => {
    expect(toCamelCase('')).toBe('');
    expect(toCamelCase('on--network-')).toBe('onNetwork');
  });
});

describe('formatTypeStyleMeta', () => {
  it('writes the size, the line height and the weight', () => {
    expect(formatTypeStyleMeta({ fontSize: '32px', lineHeight: '38px', fontWeight: 600 })).toBe(
      '32px / 38px · 600',
    );
  });
});

describe('pixelsOf', () => {
  it.each([
    ['16px', 16],
    [' 4px ', 4],
    ['1.5px', 1.5],
    ['999px', 999],
  ])('reads %s', (value, pixels) => {
    expect(pixelsOf(value)).toBe(pixels);
  });

  it.each(['', 'px', '1rem', '-4px', '50%', 'auto'])('leaves %j out', (value) => {
    expect(pixelsOf(value)).toBeUndefined();
  });
});

describe('pixelRange', () => {
  it('finds the smallest and the largest length', () => {
    expect(pixelRange(['8px', '4px', '40px', '16px'])).toEqual({ min: 4, max: 40 });
  });

  it('leaves the values out of pixels aside', () => {
    expect(pixelRange(['1rem', '12px', 'auto'])).toEqual({ min: 12, max: 12 });
  });

  it('has no range without a length in pixels', () => {
    expect(pixelRange([])).toBeUndefined();
    expect(pixelRange(['auto'])).toBeUndefined();
  });
});

describe('listFontWeights', () => {
  it('lists each weight once, from the lightest', () => {
    expect(
      listFontWeights([{ fontWeight: 600 }, { fontWeight: 400 }, { fontWeight: 600 }]),
    ).toEqual([400, 600]);
  });

  it('lists nothing without a style', () => {
    expect(listFontWeights([])).toEqual([]);
  });
});

describe('familyName', () => {
  it.each([
    ['"Space Grotesk", system-ui, sans-serif', 'Space Grotesk'],
    ["'Space Grotesk', sans-serif", 'Space Grotesk'],
    ['Inter, system-ui, sans-serif', 'Inter'],
    ['Inter', 'Inter'],
    ['', ''],
  ])('reads the first font of %j', (stack, name) => {
    expect(familyName(stack)).toBe(name);
  });
});

describe('formatVarsPath', () => {
  it.each([
    ['space-4', 'space', 'vars.space[4]'],
    ['space-10', 'space', 'vars.space[10]'],
    ['radius-xl', 'radius', 'vars.radius.xl'],
    ['radius-2xl', 'radius', "vars.radius['2xl']"],
    ['control-lg', 'size', "vars.size['control-lg']"],
    ['gutter', 'space', 'vars.space.gutter'],
    ['', 'space', "vars.space['']"],
  ])('writes %s of %s as %s', (name, group, path) => {
    expect(formatVarsPath({ name, group })).toBe(path);
  });
});

describe('formatSpacingSummary', () => {
  /**
   * Builds a token for the tests.
   *
   * @param name Token name.
   * @param value CSS value.
   * @returns The token.
   */
  const token = (name: string, value: string) => ({ name, value, usage: '' });

  it('sums up the margins and the radii of tokens.json as the SbWelcome mockup', () => {
    expect(formatSpacingSummary({ spacing: SPACING_TOKENS, radii: RADIUS_TOKENS })).toBe(
      'Échelle de 4 à 40 px, rayons de 5 à 18 px.',
    );
  });

  it('leaves the radius of the pills out', () => {
    expect(
      formatSpacingSummary({
        spacing: [],
        radii: [token('radius-sm', '8px'), token('radius-full', '999px')],
      }),
    ).toBe('Rayons de 8 à 8 px.');
  });

  it('leaves a part without lengths in pixels out', () => {
    expect(formatSpacingSummary({ spacing: [token('space-1', '4px')], radii: [] })).toBe(
      'Échelle de 4 à 4 px.',
    );
    expect(formatSpacingSummary({ spacing: [token('space-1', '1rem')], radii: [] })).toBe('');
  });

  it('writes nothing without margins or radii', () => {
    expect(formatSpacingSummary({ spacing: [], radii: [] })).toBe('');
  });
});
