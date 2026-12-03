import { describe, expect, it } from 'vitest';

import { NETWORK_IDS } from '../constants/networks';
import { getUniqueNetworks, isNetwork } from './networks';

describe('isNetwork', () => {
  it.each(NETWORK_IDS)('accepts "%s"', (network) => {
    expect(isNetwork(network)).toBe(true);
  });

  it.each(['Facebook', 'instagram', '', 'toString', undefined, null, 1, {}])(
    'rejects %j',
    (value) => {
      expect(isNetwork(value)).toBe(false);
    },
  );
});

describe('getUniqueNetworks', () => {
  it('keeps the known networks once each, in their first order', () => {
    expect(getUniqueNetworks(['x', 'instagram', 'facebook', 'x', null])).toEqual(['x', 'facebook']);
  });

  it.each([undefined, null, 'facebook', {}, 3])('gives an empty list for %j', (networks) => {
    expect(getUniqueNetworks(networks)).toEqual([]);
  });

  it('gives an empty list for an empty list', () => {
    expect(getUniqueNetworks([])).toEqual([]);
  });
});
