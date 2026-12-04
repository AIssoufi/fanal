import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPost, postQueryOptions } from '../../../../../../api/posts';
import type { PostResponse } from '../../../../../../api/types';
import { problemResponse } from '../../../../../../mocks/auth/responses';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../../../../mocks/posts/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createTestQueryClient } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { useScheduleSwitch, type UseScheduleSwitchResult } from './useScheduleSwitch';

/** Time of the tests: Friday 4 December 2026, the day before the scheduled post of the mocks. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of the post "Ouverture du week-end" of the mocks, scheduled on 5 December at 10 h 00. */
const SCHEDULED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled')?.id ?? '';

/** Requests that reached the switching routes, by path. */
let switchRequests: string[] = [];

/**
 * Counts each request of a test that reaches a switching route.
 *
 * @param event Request that MSW receives.
 */
function countSwitchRequest({ request }: { request: Request }): void {
  const { pathname } = new URL(request.url);
  if (pathname.endsWith('/unschedule') || pathname.endsWith('/schedule')) {
    switchRequests.push(pathname);
  }
}

/**
 * Signs in, reads the scheduled post of the mocks, then renders the hook on it.
 *
 * @returns The hook, the post it started from and the query client.
 */
async function renderSwitch() {
  openTestSession();
  const queryClient = createTestQueryClient();
  const sent = await getPost(SCHEDULED_ID);

  /**
   * Gives the data layer to the hook.
   *
   * @param props The children.
   * @returns The children inside the data layer.
   */
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  const view = renderHook<UseScheduleSwitchResult, { post?: PostResponse }>(
    ({ post }) => useScheduleSwitch(post),
    { wrapper: Wrapper, initialProps: { post: sent } },
  );
  return { ...view, sent, queryClient };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  switchRequests = [];
  server.events.on('request:start', countSwitchRequest);
});

afterEach(() => {
  server.events.removeListener('request:start', countSwitchRequest);
  vi.useRealTimers();
});

describe('useScheduleSwitch', () => {
  it('does nothing without a post', async () => {
    const { result } = renderHook(() => useScheduleSwitch(undefined), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
      ),
    });

    await act(() => result.current.switchSchedule());

    expect(result.current).toMatchObject({ post: undefined, action: 'unschedule', failure: null });
    expect(switchRequests).toEqual([]);
  });

  it('takes the post back to the drafts, then schedules it again at its date', async () => {
    const { result, queryClient } = await renderSwitch();
    expect(result.current.action).toBe('unschedule');

    await act(() => result.current.switchSchedule());

    expect(result.current.post).toMatchObject({
      status: 'draft',
      scheduled_at: '2026-12-05T09:00:00Z',
    });
    expect(result.current.action).toBe('reschedule');
    expect(queryClient.getQueryData(postQueryOptions(SCHEDULED_ID).queryKey)).toMatchObject({
      status: 'draft',
    });

    await act(() => result.current.switchSchedule());

    expect(result.current.post).toMatchObject({
      status: 'scheduled',
      scheduled_at: '2026-12-05T09:00:00Z',
    });
    expect(result.current.action).toBe('unschedule');
    expect(switchRequests).toHaveLength(2);
  });

  it('sends one request for two quick clicks', async () => {
    const { result } = await renderSwitch();

    await act(() =>
      Promise.all([result.current.switchSchedule(), result.current.switchSchedule()]),
    );

    expect(switchRequests).toHaveLength(1);
  });

  it('tells a refusal, and keeps the post as it was', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/unschedule'), () =>
        problemResponse({ problem: MOCK_POST_PROBLEMS.postNotUnschedulable }),
      ),
    );
    const { result, sent } = await renderSwitch();

    await act(() => result.current.switchSchedule());

    expect(result.current.post).toBe(sent);
    expect(result.current.failure).toEqual({ action: 'unschedule', isRefused: true });
  });

  it('tells a refused rescheduling, such as a date that has passed', async () => {
    const { result } = await renderSwitch();
    await act(() => result.current.switchSchedule());
    server.use(
      http.post(apiUrl('/posts/{post_id}/schedule'), () =>
        problemResponse({
          problem: MOCK_POST_PROBLEMS.invalidRequest,
          errors: [{ field: 'scheduled_at', code: 'past_date' }],
        }),
      ),
    );

    await act(() => result.current.switchSchedule());

    expect(result.current.post).toMatchObject({ status: 'draft' });
    expect(result.current.failure).toEqual({ action: 'reschedule', isRefused: true });
  });

  it('lets the user try again after a failure, which then goes away', async () => {
    server.use(
      http.post(
        apiUrl('/posts/{post_id}/unschedule'),
        () => HttpResponse.json({}, { status: 503 }),
        {
          once: true,
        },
      ),
    );
    const { result } = await renderSwitch();

    await act(() => result.current.switchSchedule());
    expect(result.current.failure).toEqual({ action: 'unschedule', isRefused: false });

    await act(() => result.current.switchSchedule());
    expect(result.current.failure).toBeNull();
    expect(result.current.post).toMatchObject({ status: 'draft' });
  });

  it('starts over for a new post sent', async () => {
    const { result, rerender, sent } = await renderSwitch();
    await act(() => result.current.switchSchedule());
    const again = { ...sent };

    rerender({ post: again });

    expect(result.current.post).toBe(again);
    expect(result.current.action).toBe('unschedule');
    rerender({ post: undefined });
    expect(result.current.post).toBeUndefined();
  });
});
