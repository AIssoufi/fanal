import { type Network, NETWORKS } from '../constants/networks';

/**
 * Tells whether a value names a network, such as a value read from the API.
 *
 * @param value Any value.
 * @returns `true` when the value is one of the networks of the design system.
 */
export function isNetwork(value: unknown): value is Network {
  return typeof value === 'string' && Object.hasOwn(NETWORKS, value);
}

/**
 * Keeps the known networks of a list once each, in their first order, such as the networks of a
 * post read from the API.
 *
 * @param networks Any value; a value that is not a list gives an empty list.
 * @returns The known networks, without duplicates.
 * @example
 * getUniqueNetworks(['x', 'instagram', 'facebook', 'x']); // ['x', 'facebook']
 */
export function getUniqueNetworks(networks: unknown): Network[] {
  if (!Array.isArray(networks)) {
    return [];
  }
  return [...new Set(networks.filter(isNetwork))];
}
