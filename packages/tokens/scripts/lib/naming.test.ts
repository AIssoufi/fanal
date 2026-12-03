import { describe, expect, it } from 'vitest';

import { toCamelCase, toContractKey } from './naming.ts';

describe('toCamelCase', () => {
  it.each([
    ['ground', 'ground'],
    ['surface-muted', 'surfaceMuted'],
    ['on-accent-tint', 'onAccentTint'],
    ['display-xl', 'displayXl'],
    ['2xl', '2xl'],
    ['net-x', 'netX'],
    ['', ''],
  ])('converts "%s" to "%s"', (name, expected) => {
    expect(toCamelCase(name)).toBe(expected);
  });
});

describe('toContractKey', () => {
  it('drops the category prefix', () => {
    expect(toContractKey({ name: 'space-10', prefix: 'space-' })).toBe('10');
    expect(toContractKey({ name: 'radius-2xl', prefix: 'radius-' })).toBe('2xl');
    expect(toContractKey({ name: 'shadow-raised', prefix: 'shadow-' })).toBe('raised');
  });

  it('keeps the whole name, in camelCase, when the prefix is empty', () => {
    expect(toContractKey({ name: 'control-lg', prefix: '' })).toBe('controlLg');
  });

  it('rejects a name without the prefix', () => {
    expect(() => toContractKey({ name: 'gap-1', prefix: 'space-' })).toThrow(
      'Token "gap-1" should start with "space-".',
    );
  });

  it('rejects a name made of the prefix only', () => {
    expect(() => toContractKey({ name: 'space-', prefix: 'space-' })).toThrow(
      'Token "space-" has no name after its "space-" prefix.',
    );
  });

  it('rejects an empty name when the prefix is empty', () => {
    expect(() => toContractKey({ name: '', prefix: '' })).toThrow('Token "" has no name');
  });
});
