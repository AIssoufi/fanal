import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { getPost, postQueryOptions } from '../../../../../../api/posts';
import type { PostResponse } from '../../../../../../api/types';
import { problemResponse } from '../../../../../../mocks/auth/responses';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../../../../mocks/posts/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createTestQueryClient } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import {
  useFailedPostActions,
  type UseFailedPostActionsParams,
  type UseFailedPostActionsResult,
} from './useFailedPostActions';

/** Id of the post "Ouverture du week-end" of the mocks that failed on X. */
const FAILED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'failed')?.id ?? '';

/** Wait between two reads of a post sent again, in the tests. */
const TEST_POLL_MS = 20;

/**
 * Signs in, reads the failed post of the mocks, then renders the hook on it.
 *
 * @param params Options of the hook, but its post.
 * @returns The hook, the post it started from and the query client.
 */
async function renderActions(params: Omit<UseFailedPostActionsParams, 'post'> = {}) {
  openTestSession();
  const queryClient = createTestQueryClient();
  const failed = await getPost(FAILED_ID);

  /**
   * Gives the data layer to the hook.
   *
   * @param props The children.
   * @returns The children inside the data layer.
   */
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  const view = renderHook<UseFailedPostActionsResult, { post?: PostResponse }>(
    ({ post }) => useFailedPostActions({ post, pollIntervalMs: TEST_POLL_MS, ...params }),
    { wrapper: Wrapper, initialProps: { post: failed } },
  );
  return { ...view, failed, queryClient };
}

describe('useFailedPostActions', () => {
  it('gives nothing without a post, and does nothing', async () => {
    const { result, rerender } = await renderActions();
    rerender({ post: undefined });

    await act(() => result.current.retry());

    expect(result.current).toMatchObject({ post: undefined, failure: null });
    await expect(getPost(FAILED_ID)).resolves.toMatchObject({ status: 'failed' });
  });

  it('sends the post again, which the mocks publish at once', async () => {
    const { result, queryClient } = await renderActions();
    expect(result.current.post?.status).toBe('failed');

    await act(() => result.current.retry());

    expect(result.current.post?.status).toBe('published');
    expect(queryClient.getQueryData(postQueryOptions(FAILED_ID).queryKey)).toMatchObject({
      status: 'published',
    });
  });

  it('reads a post sent again until the queue settles it', async () => {
    const { result, failed } = await renderActions();
    const scheduled = { ...failed, status: 'scheduled' as const };
    let isSettled = false;
    let reads = 0;
    server.use(
      http.post(apiUrl('/posts/{post_id}/retry'), () => HttpResponse.json(scheduled)),
      http.get(apiUrl('/posts/{post_id}'), () => {
        reads += 1;
        return HttpResponse.json(isSettled ? { ...failed, status: 'published' } : scheduled);
      }),
    );

    await act(() => result.current.retry());
    expect(result.current.post?.status).toBe('scheduled');
    const readsBeforeSettled = reads;
    await waitFor(() => {
      expect(reads).toBeGreaterThan(readsBeforeSettled + 1);
    });
    expect(result.current.post?.status).toBe('scheduled');

    isSettled = true;
    await waitFor(() => {
      expect(result.current.post?.status).toBe('published');
    });
    const readsOnceSettled = reads;
    await new Promise((resolve) => setTimeout(resolve, TEST_POLL_MS * 3));
    expect(reads).toBe(readsOnceSettled);
  });

  it('takes the post back to the drafts, then tells the screen', async () => {
    const onEdited = vi.fn();
    const { result } = await renderActions({ onEdited });

    await act(() => result.current.edit());

    expect(result.current.post?.status).toBe('draft');
    expect(onEdited).toHaveBeenCalledOnce();
  });

  it('sends one request for two quick clicks', async () => {
    const onEdited = vi.fn();
    const { result } = await renderActions({ onEdited });

    await act(() => Promise.all([result.current.edit(), result.current.edit()]));

    expect(onEdited).toHaveBeenCalledOnce();
    // A second request would meet a draft, which the API refuses to take back to the drafts.
    expect(result.current.failure).toBeNull();
  });

  it('tells a refusal, and keeps the post as it was', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/retry'), () =>
        problemResponse({ problem: MOCK_POST_PROBLEMS.postNotRetryable }),
      ),
    );
    const { result, failed } = await renderActions();

    await act(() => result.current.retry());

    expect(result.current.post).toMatchObject({ id: failed.id, status: 'failed' });
    expect(result.current.failure).toEqual({ action: 'retry', isRefused: true });
  });

  it('forgets the failure of a post once the screen shows another one', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/retry'), () =>
        problemResponse({ problem: MOCK_POST_PROBLEMS.postNotRetryable }),
      ),
    );
    const { result, rerender, failed } = await renderActions();
    await act(() => result.current.retry());
    expect(result.current.failure).not.toBeNull();

    rerender({ post: { ...failed, id: 'autre-publication' } });

    expect(result.current.post?.id).toBe('autre-publication');
    expect(result.current.failure).toBeNull();
  });

  it('tells another failure, which a success then clears', async () => {
    const onEdited = vi.fn();
    server.use(
      http.post(
        apiUrl('/posts/{post_id}/unschedule'),
        () => HttpResponse.json({}, { status: 503 }),
        {
          once: true,
        },
      ),
    );
    const { result } = await renderActions({ onEdited });

    await act(() => result.current.edit());
    expect(result.current.failure).toEqual({ action: 'edit', isRefused: false });
    expect(onEdited).not.toHaveBeenCalled();

    await act(() => result.current.edit());
    expect(result.current.failure).toBeNull();
    expect(onEdited).toHaveBeenCalledOnce();
  });
});
