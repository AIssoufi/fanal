import { describe, expect, it } from 'vitest';

import { buildMockStats } from '../mocks/stats/utils';
import { openTestSession } from '../test/session';
import { STATS_QUERY_KEY } from './constants';
import { getStats, statsQueryOptions } from './stats';

describe('getStats', () => {
  it('reads the statistics of the period', async () => {
    openTestSession();

    await expect(getStats('30d')).resolves.toEqual(buildMockStats('30d'));
  });
});

describe('statsQueryOptions', () => {
  it('keys the statistics by their period', async () => {
    openTestSession();
    const options = statsQueryOptions('7d');

    expect(options.queryKey).toEqual([STATS_QUERY_KEY, '7d']);
    await expect(options.queryFn?.({ queryKey: options.queryKey } as never)).resolves.toMatchObject(
      { period: '7d' },
    );
  });
});
