import { describe, expect, it } from 'vitest';

import { formatAccountMeta, formatSimulatedNotice, networkNameOf } from './networks';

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

describe('formatSimulatedNotice', () => {
  it.each([
    ['facebook', 'Facebook'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
    ['tiktok', 'TikTok'],
    ['x', 'X'],
  ])('names the network %s', (network, name) => {
    expect(formatSimulatedNotice(network)).toBe(
      `La connexion à ${name} est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé.`,
    );
  });

  it.each([undefined, '', 'Facebook', 'myspace'])('names no unknown network (%j)', (network) => {
    expect(formatSimulatedNotice(network)).toBe(
      'La connexion est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé.',
    );
  });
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
