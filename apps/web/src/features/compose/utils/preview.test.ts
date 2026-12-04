import { describe, expect, it } from 'vitest';

import { getNetworkNote } from './preview';

describe('getNetworkNote', () => {
  it('tells how Facebook and LinkedIn cut a long text', () => {
    expect(getNetworkNote({ network: 'facebook', body: '' })).toBe(
      'Sur mobile, Facebook coupe les textes longs après quelques lignes.',
    );
    expect(getNetworkNote({ network: 'linkedin', body: 'Bonjour' })).toBe(
      'LinkedIn n’affiche que les 3 premières lignes : la première phrase doit donner envie de lire la suite.',
    );
  });

  it('tells a text that fits X, up to its limit', () => {
    expect(getNetworkNote({ network: 'x', body: '' })).toBe('Le texte tient dans la limite de X.');
    expect(getNetworkNote({ network: 'x', body: 'a'.repeat(280) })).toBe(
      'Le texte tient dans la limite de X.',
    );
  });

  it('tells a text too long for X, from one character past its limit', () => {
    expect(getNetworkNote({ network: 'x', body: 'a'.repeat(281) })).toBe(
      'Ce texte dépasse de 1 caractère la limite de X.',
    );
  });

  it('gives no note for the networks that the mockup leaves out', () => {
    expect(getNetworkNote({ network: 'youtube', body: 'Bonjour' })).toBeUndefined();
    expect(getNetworkNote({ network: 'tiktok', body: 'Bonjour' })).toBeUndefined();
  });
});
