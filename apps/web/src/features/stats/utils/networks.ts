import type { NetworkStatsResponse } from '../../../api/types';
import { STATS_NETWORK_ORDER } from '../constants/networks';

/**
 * Tells where a network goes in the table.
 *
 * @param network Network of a row.
 * @returns Its place in the order of the mockup, after every known network for another one.
 */
function rankOf(network: string): number {
  const index = STATS_NETWORK_ORDER.indexOf(network as (typeof STATS_NETWORK_ORDER)[number]);
  return index === -1 ? STATS_NETWORK_ORDER.length : index;
}

/**
 * Puts the rows of the table by network in the order of the mockup: Facebook, LinkedIn, X,
 * YouTube, TikTok, then any other network in the order of the API.
 *
 * @param rows Rows of the API, in its order.
 * @returns A new array of the rows, sorted.
 */
export function sortNetworkRows(rows: readonly NetworkStatsResponse[]): NetworkStatsResponse[] {
  return [...rows].sort((first, second) => rankOf(first.network) - rankOf(second.network));
}
