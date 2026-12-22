import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../../api/types';
import { ToastContext } from '../../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../../components/ToastProvider/types';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { mockPostsState } from '../../../../../mocks/posts/state';
import { toMockPost } from '../../../../../mocks/posts/utils';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createTestQueryClient } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { useDeleteDraft, type UseDeleteDraftParams } from './useDeleteDraft';

/**
 * Builds a post of the mocks, as `GET /posts` answers it.
 *
 * @param index Rank of the post among the seeds of the mocks.
 * @returns The post.
 */
function mockPost(index: number): PostResponse {
  const seed = MOCK_POST_SEEDS[index];
  if (!seed) {
    throw new Error(`No seed at ${String(index)}.`);
  }
  return toMockPost({ seed, now: Date.now() });
}

/** The draft "Fil : 5 étapes du verre soufflé". */
const THREAD_DRAFT = mockPost(0);

/** The scheduled post "Ouverture du week-end", which no longer is a draft. */
const SCHEDULED_POST = mockPost(4);

/**
 * Renders the hook in a data layer of its own, with toasts that the test reads.
 *
 * @param params What to do once a draft is gone.
 * @returns The hook, the toasts it showed and the query client.
 */
function renderDeleteDraft(params?: UseDeleteDraftParams) {
  openTestSession();
  const queryClient: QueryClient = createTestQueryClient();
  const toasts: ToastRequest[] = [];
  const toastApi: ToastApi = {
    showToast: (toast) => {
      toasts.push(toast);
      return String(toasts.length);
    },
    dismissToast: () => undefined,
  };
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

  /**
   * Gives the data layer and the toasts to the hook.
   *
   * @returns The children inside both.
   */
  function Wrapper({ children }: { children?: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastContext.Provider value={toastApi}>{children}</ToastContext.Provider>
      </QueryClientProvider>
    );
  }

  const view = renderHook(() => useDeleteDraft(params), { wrapper: Wrapper });
  return { ...view, toasts, invalidate };
}

describe('useDeleteDraft', () => {
  it('asks to confirm a deletion, then keeps the draft', () => {
    const { result } = renderDeleteDraft();
    expect(result.current.draft).toBeUndefined();

    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });
    expect(result.current.draft).toBe(THREAD_DRAFT);

    act(() => {
      result.current.keep();
    });
    expect(result.current.draft).toBeUndefined();
    expect(mockPostsState.deletedIds.size).toBe(0);
  });

  it('deletes the draft, tells it, reads the lists again and gives the focus back', async () => {
    const onDeleted = vi.fn();
    const { result, toasts, invalidate } = renderDeleteDraft({ onDeleted });
    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });

    await act(() => result.current.confirm());

    expect(mockPostsState.deletedIds.has(THREAD_DRAFT.id)).toBe(true);
    expect(result.current.draft).toBeUndefined();
    expect(result.current.isDeleting).toBe(false);
    expect(toasts).toEqual([{ message: 'Brouillon supprimé.' }]);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
    expect(onDeleted).toHaveBeenCalledOnce();
  });

  it('waits for the API before closing, and tells that a deletion is on its way', async () => {
    let answer: (() => void) | undefined;
    server.use(
      http.delete(
        apiUrl('/posts/{post_id}'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(new HttpResponse(null, { status: 204 }));
            };
          }),
      ),
    );
    const { result } = renderDeleteDraft();
    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });

    let deletion: Promise<void> | undefined;
    act(() => {
      deletion = result.current.confirm();
    });
    expect(result.current.isDeleting).toBe(true);
    expect(result.current.draft).toBe(THREAD_DRAFT);

    await waitFor(() => {
      expect(answer).toBeDefined();
    });
    await act(async () => {
      answer?.();
      await deletion;
    });
    expect(result.current.isDeleting).toBe(false);
    expect(result.current.draft).toBeUndefined();
  });

  it('counts a draft that another member deleted first as deleted', async () => {
    const onDeleted = vi.fn();
    mockPostsState.deletedIds.add(THREAD_DRAFT.id);
    const { result, toasts } = renderDeleteDraft({ onDeleted });
    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });

    await act(() => result.current.confirm());

    expect(toasts).toEqual([{ message: 'Brouillon supprimé.' }]);
    expect(onDeleted).toHaveBeenCalledOnce();
  });

  it('keeps a post that left the drafts, and tells why', async () => {
    const onDeleted = vi.fn();
    const { result, toasts, invalidate } = renderDeleteDraft({ onDeleted });
    act(() => {
      result.current.askToDelete(SCHEDULED_POST);
    });

    await act(() => result.current.confirm());

    expect(mockPostsState.deletedIds.size).toBe(0);
    expect(result.current.draft).toBeUndefined();
    expect(toasts).toEqual([
      {
        message:
          'Ce brouillon ne peut plus être supprimé\u00a0: il a été envoyé en validation ou programmé.',
      },
    ]);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it.each([
    ['the network is lost', () => HttpResponse.error()],
    ['the API fails', () => new HttpResponse(null, { status: 500 })],
  ])('offers to try again when %s, then deletes', async (_name, fail) => {
    server.use(http.delete(apiUrl('/posts/{post_id}'), fail, { once: true }));
    const onDeleted = vi.fn();
    const { result, toasts, invalidate } = renderDeleteDraft({ onDeleted });
    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });

    await act(() => result.current.confirm());

    expect(result.current.draft).toBeUndefined();
    expect(toasts).toEqual([
      {
        tone: 'error',
        message: expect.any(String) as string,
        actionLabel: 'Réessayer',
        onAction: expect.any(Function) as () => void,
      },
    ]);
    expect(invalidate).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();

    await act(async () => {
      toasts[0]?.onAction?.();
      await vi.waitFor(() => {
        expect(onDeleted).toHaveBeenCalledOnce();
      });
    });
    expect(mockPostsState.deletedIds.has(THREAD_DRAFT.id)).toBe(true);
    expect(toasts.at(-1)).toEqual({ message: 'Brouillon supprimé.' });
  });

  it('does nothing when nothing waits for a confirmation', async () => {
    const { result, toasts } = renderDeleteDraft();

    await act(() => result.current.confirm());

    expect(mockPostsState.deletedIds.size).toBe(0);
    expect(toasts).toEqual([]);
  });

  it('works without a callback', async () => {
    const { result, toasts } = renderDeleteDraft();
    act(() => {
      result.current.askToDelete(THREAD_DRAFT);
    });

    await act(() => result.current.confirm());

    expect(toasts).toEqual([{ message: 'Brouillon supprimé.' }]);
  });
});
