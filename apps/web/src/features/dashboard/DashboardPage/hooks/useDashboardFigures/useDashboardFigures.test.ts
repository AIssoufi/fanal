import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../../api/types';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../test/query';
import { firstMockPost } from '../../../../../test/posts';
import { openTestSession } from '../../../../../test/session';
import { useDashboardFigures } from './useDashboardFigures';

/** Thursday 3 December 2026, 09:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Start of November on the clock of Paris, as the dashboard reads the previous month. */
const NOVEMBER_START = '2026-10-31T23:00:00.000Z';

/** The figures with the mocks on the day of the mockup, November aside. */
const MOCK_FIGURES = [
  {
    label: 'Programmées en décembre',
    value: '6',
    hint: 'dont 2 aujourd’hui',
    compactLabel: 'Programmées',
    compactHint: 'en décembre',
  },
  { label: 'Brouillons', value: '4', hint: '3 avec une date prévue', compactHint: '3 datés' },
  {
    label: 'Publiées en novembre',
    value: '0',
    hint: undefined,
    compactLabel: 'Publiées',
    compactHint: 'en novembre',
    isHiddenOnPhone: true,
  },
  {
    label: 'Comptes connectés',
    value: '5',
    hint: '1 à reconnecter bientôt',
    compactLabel: 'Comptes',
    compactHint: '1 à reconnecter',
    isHiddenOnPhone: true,
  },
];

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
 * Counts the requests that reach `GET /calendar`, which the mocks still answer.
 *
 * @returns The requests so far.
 */
function countCalendarReads(): { count: number } {
  const requests = { count: 0 };
  server.use(
    http.get(apiUrl('/calendar'), () => {
      requests.count += 1;
      return undefined;
    }),
  );
  return requests;
}

describe('useDashboardFigures', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives nothing without a session, and reads nothing', async () => {
    const requests = countCalendarReads();

    const { result } = renderHook(
      () => useDashboardFigures({ today: '2026-12-03', timeZone: 'Europe/Paris', now: NOW }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(requests.count).toBe(0);
  });

  it('counts the posts of the month, the drafts and the accounts of the mocks', async () => {
    openTestSession();

    const { result } = renderHook(
      () => useDashboardFigures({ today: '2026-12-03', timeZone: 'Europe/Paris', now: NOW }),
      { wrapper: createQueryWrapper() },
    );

    expect(result.current).toBeUndefined();
    await waitFor(() => {
      expect(result.current).toEqual(MOCK_FIGURES);
    });
  });

  it('counts the publications of the previous month', async () => {
    openTestSession();
    const published: PostResponse = {
      ...firstMockPost(NOW),
      status: 'published',
      scheduled_at: '2026-11-20T09:00:00Z',
    };
    published.targets = published.targets.map((target) => ({ ...target, status: 'published' }));
    server.use(
      http.get(apiUrl('/calendar'), ({ request }) => {
        const from = new URL(request.url).searchParams.get('from');
        return from === NOVEMBER_START ? HttpResponse.json({ items: [published] }) : undefined;
      }),
    );

    const { result } = renderHook(
      () => useDashboardFigures({ today: '2026-12-03', timeZone: 'Europe/Paris', now: NOW }),
      { wrapper: createQueryWrapper() },
    );

    const targets = String(published.targets.length);
    await waitFor(() => {
      expect(result.current?.[2]).toMatchObject({
        label: 'Publiées en novembre',
        value: targets,
        hint: `sur ${targets} ${published.targets.length === 1 ? 'compte' : 'comptes'}`,
      });
    });
    expect(result.current?.[0]).toEqual(MOCK_FIGURES[0]);
  });

  it('gives nothing for a time zone that gives no month, and reads no calendar', async () => {
    openTestSession();
    const requests = countCalendarReads();

    const { result } = renderHook(
      () => useDashboardFigures({ today: '2026-12-03', timeZone: 'Europe/Nowhere', now: NOW }),
      { wrapper: createQueryWrapper() },
    );

    await settle();
    expect(result.current).toBeUndefined();
    expect(requests.count).toBe(0);
  });
});
