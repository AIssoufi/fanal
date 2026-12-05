import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../../api/types';
import { mockAccountOn } from '../../../test/accounts';
import {
  countSignedCharacters,
  getAccountSignature,
  getNetworkSignatures,
  signText,
} from './signature';

/** Signature of the Facebook page of the mocks. */
const FACEBOOK_SIGNATURE = 'Maison Lumen, atelier de luminaires · #maisonlumen';

/**
 * Builds an account of the mocks with other settings, which a bad answer of the API may give.
 *
 * @param settings Settings of the account.
 * @returns The LinkedIn page with these settings.
 */
function linkedinWith(settings: unknown): AccountResponse {
  return { ...mockAccountOn('linkedin'), settings: settings as AccountResponse['settings'] };
}

describe('signText', () => {
  it.each([
    ['Live jeudi.', 'Live jeudi.\n\nMaison Lumen'],
    ['Live jeudi. \t\r\n\n', 'Live jeudi.\n\nMaison Lumen'],
    ['  Live\n\njeudi.', '  Live\n\njeudi.\n\nMaison Lumen'],
    ['', '\n\nMaison Lumen'],
  ])('signs %j after a blank line, as the API does', (text, signed) => {
    expect(signText({ text, signature: 'Maison Lumen' })).toBe(signed);
  });

  it.each(['', '   ', '\n\t', undefined])(
    'leaves the text as it is with the signature %j',
    (signature) => {
      expect(signText({ text: 'Live jeudi. \n', signature })).toBe('Live jeudi. \n');
    },
  );
});

describe('getAccountSignature', () => {
  it('reads the signature of the Facebook page', () => {
    expect(getAccountSignature(mockAccountOn('facebook'))).toBe(FACEBOOK_SIGNATURE);
  });

  it.each([undefined, null, 'oui', {}, { signature: 12 }, { signature: null }])(
    'reads the settings %j as no signature',
    (settings) => {
      expect(getAccountSignature(linkedinWith(settings))).toBe('');
    },
  );

  it('gives no signature without an account', () => {
    expect(getAccountSignature()).toBe('');
  });
});

describe('getNetworkSignatures', () => {
  it('groups the signatures by network, without the blank ones', () => {
    const accounts = [
      mockAccountOn('facebook'),
      mockAccountOn('linkedin'),
      linkedinWith({ signature: 'Atelier' }),
      linkedinWith({ signature: '  ' }),
      linkedinWith({ signature: 'Lumen' }),
    ];

    expect(getNetworkSignatures(accounts)).toEqual({
      facebook: [FACEBOOK_SIGNATURE],
      linkedin: ['Atelier', 'Lumen'],
    });
  });

  it('gives none without accounts', () => {
    expect(getNetworkSignatures([])).toEqual({});
  });
});

describe('countSignedCharacters', () => {
  it('counts the text with the signature of its network and the blank line', () => {
    const count = countSignedCharacters({
      text: 'Live',
      network: 'x',
      signatures: { x: ['Lumen'], facebook: ['Maison Lumen, atelier'] },
    });

    expect(count).toBe(11);
  });

  it('counts the longest signed text of a network of several accounts', () => {
    const count = countSignedCharacters({
      text: 'Live',
      network: 'linkedin',
      signatures: { linkedin: ['A', 'Atelier Lumen', 'Lumen'] },
    });

    expect(count).toBe(4 + 2 + 13);
  });

  it('counts a link of the signature 23 on X, as the network does', () => {
    const count = countSignedCharacters({
      text: 'Live',
      network: 'x',
      signatures: { x: ['https://maisonlumen.fr/boutique'] },
    });

    expect(count).toBe(4 + 2 + 23);
  });

  it('counts the text alone without a signature on its network', () => {
    expect(countSignedCharacters({ text: 'Live', network: 'x' })).toBe(4);
    expect(countSignedCharacters({ text: 'Live', network: 'x', signatures: { x: [] } })).toBe(4);
    expect(countSignedCharacters({ text: '', network: 'x', signatures: {} })).toBe(0);
  });
});
