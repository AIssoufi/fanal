import { describe, expect, it } from 'vitest';

import { NETWORK_IDS, NETWORKS } from './networks';

describe('NETWORKS', () => {
  it('lists the five networks of the design system with their abbreviations', () => {
    expect(NETWORK_IDS).toEqual(['facebook', 'linkedin', 'youtube', 'tiktok', 'x']);
    expect(NETWORK_IDS.map((network) => NETWORKS[network].abbreviation)).toEqual([
      'f',
      'in',
      'YT',
      'TT',
      'X',
    ]);
  });
});
