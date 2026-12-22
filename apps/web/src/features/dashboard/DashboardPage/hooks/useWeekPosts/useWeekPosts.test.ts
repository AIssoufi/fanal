import { renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { useWeekPosts } from './useWeekPosts';

/** Thursday 3 December 2026, 09:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Time left to a read that the hook would start, before a test says that none went out. */
const SETTLE_DELAY_MS = 50;

/**
 * Lets the reads that the hook started reach the mocks.
 *
 * @returns Once the delay is over.
 */
async function settle(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, SETTLE_DELAY_MS);
  });
}

/**
 * Keeps the periods that reach `GET /calendar`, which the mocks still answer.
 *
 * @returns The periods asked so far.
 */
function recordCalendarReads(): string[] {
  const periods: string[] = [];
  server.use(
    http.get(apiUrl('/calendar'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      periods.push(`${params.get('from') ?? ''}/${params.get('to') ?? ''}`);
      return undefined;
    }),
  );
  return periods;
}

describe('useWeekPosts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives nothing without a session, and reads nothing', async () => {
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useWeekPosts({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(periods).toEqual([]);
  });

  it('lists the posts of the seven days from today, on the clock of the user', async () => {
    openTestSession();
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useWeekPosts({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    await waitFor(() => {
      expect(result.current).toBeDefined();
    });
    expect(periods).toEqual(['2026-12-02T23:00:00.000Z/2026-12-09T23:00:00.000Z']);
    expect(
      result.current?.map(({ date, time, title, status }) => `${date} ${time} ${title} ${status}`),
    ).toEqual([
      '2026-12-03 12:00 Portrait de verrier scheduled',
      '2026-12-03 18:00 Soufflage en direct scheduled',
      '2026-12-05 10:00 Ouverture du week-end scheduled',
      '2026-12-05 10:00 Ouverture du week-end failed',
      '2026-12-08 09:00 Fil\u00a0: 5 étapes du verre soufflé draft',
    ]);
  });

  it('gives nothing for a time zone that gives no week, and reads nothing', async () => {
    openTestSession();
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useWeekPosts({ today: '2026-12-03', timeZone: 'Europe/Nowhere' }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(periods).toEqual([]);
  });
});
