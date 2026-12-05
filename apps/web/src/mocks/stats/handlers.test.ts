import { describe, expect, it } from 'vitest';

import { getStats } from '../../api/stats';
import type { StatsPeriod } from '../../api/types';
import { openTestSession } from '../../test/session';
import { buildMockStats } from './utils';

describe('statsHandlers', () => {
  it('answers the figures of the Stats mockup for the period asked', async () => {
    openTestSession();

    await expect(getStats('7d')).resolves.toEqual(buildMockStats('7d'));
    await expect(getStats('90d')).resolves.toEqual(buildMockStats('90d'));
  });

  it('refuses an unknown period', async () => {
    openTestSession();

    await expect(getStats('1y' as StatsPeriod)).rejects.toMatchObject({ status: 422 });
  });

  it('answers 401 without a session', async () => {
    await expect(getStats('30d')).rejects.toMatchObject({ status: 401 });
  });
});
