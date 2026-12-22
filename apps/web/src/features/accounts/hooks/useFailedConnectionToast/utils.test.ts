import { describe, expect, it } from 'vitest';

import type { Network } from '../../../../api/types';
import { getFailureMessage } from './utils';

describe('getFailureMessage', () => {
  it('names the network that refused', () => {
    expect(getFailureMessage({ failure: 'refus', network: 'linkedin' })).toBe(
      'Connexion annulée\u00a0: LinkedIn n’a pas autorisé Fanal.',
    );
  });

  it.each([undefined, 'myspace' as Network])('names no network for %j', (network) => {
    expect(getFailureMessage({ failure: 'refus', network })).toBe(
      'Connexion annulée\u00a0: le réseau n’a pas autorisé Fanal.',
    );
  });

  it.each([
    [
      'expire',
      'La connexion a pris trop de temps. Recommencez depuis «\u00a0Connecter un compte\u00a0».',
    ],
    ['erreur', 'Le compte n’a pas pu être connecté. Réessayez.'],
  ] as const)('keeps the message of %s, even with a network', (failure, message) => {
    expect(getFailureMessage({ failure, network: 'x' })).toBe(message);
  });
});
