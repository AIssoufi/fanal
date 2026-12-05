import { renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { pendingPostsQueryOptions } from '../../../../../api/reviews';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { firstMockPost } from '../../../../../test/posts';
import { createQueryWrapper, createTestQueryClient } from '../../../../../test/query';
import { openReviewedEditorTestSession, openTestSession } from '../../../../../test/session';
import { useDashboardAside } from './useDashboardAside';

/** Thursday 3 December 2026, 09:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Tip of the Dashboard mockup, which the mocks give on its day. */
const MOCKUP_TIP =
  'Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur TikTok le samedi garderait le fil actif.';

/**
 * Keeps the states asked to `GET /posts`, which the mocks still answer.
 *
 * @returns The `status` parameters of the reads so far, one text per read.
 */
function recordPostReads(): string[] {
  const reads: string[] = [];
  server.use(
    http.get(apiUrl('/posts'), ({ request }) => {
      reads.push(new URL(request.url).searchParams.getAll('status').join(','));
      return undefined;
    }),
  );
  return reads;
}

describe('useDashboardAside', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives nothing without a session', () => {
    const { result } = renderHook(
      () => useDashboardAside({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    expect(result.current).toEqual({ pendingPosts: undefined, accounts: undefined, tip: '' });
  });

  it('reads the posts to review, the accounts and the tip for an admin', async () => {
    openTestSession();

    const { result } = renderHook(
      () => useDashboardAside({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper() },
    );

    await waitFor(() => {
      expect(result.current.tip).toBe(MOCKUP_TIP);
    });
    expect(result.current.pendingPosts?.map(({ title }) => title)).toEqual([
      'Nouvelles suspensions',
      'Montage d’une suspension',
    ]);
    expect(result.current.accounts).toHaveLength(5);
  });

  it('neither reads nor gives the posts to review to a member who does not review', async () => {
    await openReviewedEditorTestSession();
    const reads = recordPostReads();
    const queryClient = createTestQueryClient();
    // The count of the sidebar may have read them already, for every member.
    queryClient.setQueryData(pendingPostsQueryOptions().queryKey, {
      items: [firstMockPost(NOW)],
    });

    const { result } = renderHook(
      () => useDashboardAside({ today: '2026-12-03', timeZone: 'Europe/Paris' }),
      { wrapper: createQueryWrapper(queryClient) },
    );

    await waitFor(() => {
      expect(result.current.tip).not.toBe('');
    });
    expect(result.current.pendingPosts).toBeUndefined();
    expect(reads).not.toContain('pending_review');
  });
});
