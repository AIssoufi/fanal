import { describe, expect, it } from 'vitest';

import type { Network } from '../../../api/types';
import { X_LINK_LENGTH } from '../constants/networks';
import { countCharacters } from './characterCount';

/** A link longer than the 23 characters that X counts for it. */
const LINK = 'https://maisonlumen.fr/suspensions/opaline-en-verre-souffle';

/** Every network, in the order of the design system. */
const NETWORKS: Network[] = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'];

describe('countCharacters', () => {
  it.each(NETWORKS)('counts each code point once on %s', (network) => {
    expect(countCharacters({ text: '', network })).toBe(0);
    expect(countCharacters({ text: 'Été à l’atelier', network })).toBe(15);
    expect(countCharacters({ text: 'Allumées ✨', network })).toBe(10);
    expect(countCharacters({ text: '🕯️', network })).toBe(2);
    expect(countCharacters({ text: 'Ligne 1\nLigne 2', network })).toBe(15);
  });

  it.each([
    [LINK, X_LINK_LENGTH],
    [`Voir ${LINK}`, 5 + X_LINK_LENGTH],
    [`${LINK} et ${LINK}`, X_LINK_LENGTH + 4 + X_LINK_LENGTH],
    ['http://a.fr', X_LINK_LENGTH],
    ['HTTPS://MAISONLUMEN.FR', X_LINK_LENGTH],
    ['maisonlumen.fr', 14],
    ['https:// sans adresse', 21],
    [`${LINK}!`, X_LINK_LENGTH],
  ])('counts each link as 23 characters on X: %s', (text, count) => {
    expect(countCharacters({ text, network: 'x' })).toBe(count);
  });

  it('counts a link in full on the other networks', () => {
    expect(countCharacters({ text: LINK, network: 'linkedin' })).toBe(LINK.length);
  });

  it('gives the same count when called again, the pattern keeping no state', () => {
    const first = countCharacters({ text: `${LINK} ${LINK}`, network: 'x' });

    expect(countCharacters({ text: `${LINK} ${LINK}`, network: 'x' })).toBe(first);
  });
});
