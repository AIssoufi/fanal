import { describe, expect, it } from 'vitest';

import { formatAccountMeta, formatContinueTo, networkNameOf } from './networks';

describe('networkNameOf', () => {
  it.each([
    ['facebook', 'Facebook'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
    ['tiktok', 'TikTok'],
    ['x', 'X'],
  ])('names %s', (network, name) => {
    expect(networkNameOf(network)).toBe(name);
  });

  it.each([undefined, '', 'TikTok', 'myspace'])('names no unknown network (%j)', (network) => {
    expect(networkNameOf(network)).toBeUndefined();
  });
});

describe('formatContinueTo', () => {
  it.each([
    ['facebook', 'Continuer vers Facebook'],
    ['x', 'Continuer vers X'],
    ['tiktok', 'Continuer vers TikTok'],
  ])('names the network %s', (network, label) => {
    expect(formatContinueTo(network)).toBe(label);
  });

  it.each([undefined, '', 'Facebook'])(
    'says « Continuer » for an unknown network (%j)',
    (network) => {
      expect(formatContinueTo(network)).toBe('Continuer');
    },
  );
});

describe('formatAccountMeta', () => {
  it('names the network and the handle', () => {
    expect(formatAccountMeta({ network: 'tiktok', handle: '@lumen.atelier' })).toBe(
      'TikTok · @lumen.atelier',
    );
  });

  it('gives the handle alone for an unknown network', () => {
    expect(formatAccountMeta({ network: 'myspace' as never, handle: 'Page entreprise' })).toBe(
      'Page entreprise',
    );
  });

  it('gives the network alone without a handle, and nothing without an account', () => {
    expect(formatAccountMeta({ network: 'x', handle: '' })).toBe('X');
    expect(formatAccountMeta()).toBe('');
  });
});
