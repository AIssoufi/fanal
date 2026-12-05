import { renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { useQuietWeekend } from './useQuietWeekend';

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

describe('useQuietWeekend', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives nothing without a session, and reads nothing', async () => {
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useQuietWeekend({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(periods).toEqual([]);
  });

  it('finds the weekend of 12 December in the three weeks of the mocks', async () => {
    openTestSession();
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useQuietWeekend({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    await waitFor(() => {
      expect(result.current).toBe('2026-12-12');
    });
    expect(periods).toEqual(['2026-12-02T23:00:00.000Z/2026-12-23T23:00:00.000Z']);
  });

  it('gives nothing for a time zone that gives no period, and reads nothing', async () => {
    openTestSession();
    const periods = recordCalendarReads();

    const { result } = renderHook(
      () => useQuietWeekend({ today: '2026-12-03', timeZone: 'Europe/Nowhere' }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(periods).toEqual([]);
  });
});
