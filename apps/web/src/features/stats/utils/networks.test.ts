import { describe, expect, it } from 'vitest';

import type { Network, NetworkStatsResponse } from '../../../api/types';
import { sortNetworkRows } from './networks';

/**
 * Builds a row of the table without figures.
 *
 * @param network Network of the row.
 * @returns The row.
 */
function rowOf(network: string): NetworkStatsResponse {
  return { network: network as Network, posts: 0, impressions: 0, interactions: 0 };
}

describe('sortNetworkRows', () => {
  it('puts the networks of the API in the order of the mockup', () => {
    const rows = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'].map(rowOf);

    expect(sortNetworkRows(rows).map((row) => row.network)).toEqual([
      'facebook',
      'linkedin',
      'x',
      'youtube',
      'tiktok',
    ]);
    expect(rows.map((row) => row.network)[4]).toBe('x');
  });

  it('puts another network last, and keeps an empty table empty', () => {
    const rows = ['mastodon', 'tiktok', 'bluesky', 'facebook'].map(rowOf);

    expect(sortNetworkRows(rows).map((row) => row.network)).toEqual([
      'facebook',
      'tiktok',
      'mastodon',
      'bluesky',
    ]);
    expect(sortNetworkRows([])).toEqual([]);
  });
});
