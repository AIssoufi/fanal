import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { postQueryOptions } from '../../../../api/posts';
import { approvePost, getPostHistory } from '../../../../api/reviews';
import { ToastContext } from '../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../components/ToastProvider/types';
import { problemResponse } from '../../../../mocks/auth/responses';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { MOCK_REVIEW_PROBLEMS } from '../../../../mocks/reviews/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import { useCancelDecision } from './useCancelDecision';

/** Time of the tests: Friday 4 December 2026, 10:00 in Paris, before the planned dates. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of "Nouvelles suspensions", which Hugo Martin submitted. */
const PENDING_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review')?.id ?? '';

/** Route of the cancellation, which the tests answer otherwise. */
const CANCEL_ROUTE = apiUrl('/posts/{post_id}/cancel-decision');

/**
 * Renders the hook in a data layer of its own, with toasts that the test reads.
 *
 * @param onCancelled Called once the API cancelled the decision.
 * @returns The hook, the toasts it showed and the query client.
 */
function renderCancellation(onCancelled?: () => void) {
  openTestSession();
  const queryClient = createTestQueryClient();
  const toasts: ToastRequest[] = [];
  const toastApi: ToastApi = {
    showToast: (toast) => {
      toasts.push(toast);
      return String(toasts.length);
    },
    dismissToast: () => undefined,
  };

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

  const view = renderHook(() => useCancelDecision({ postId: PENDING_ID, onCancelled }), {
    wrapper: Wrapper,
  });
  return { ...view, toasts, queryClient };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCancelDecision', () => {
  it('starts with nothing cancelled', () => {
    const { result } = renderCancellation();

    expect(result.current).toMatchObject({ isCancelling: false, isRefused: false, cancelCount: 0 });
  });

  it('cancels the decision, keeps the post in the cache, tells it and reads the lists again', async () => {
    const onCancelled = vi.fn();
    const { result, toasts, queryClient } = renderCancellation(onCancelled);
    await approvePost({ postId: PENDING_ID });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(() => result.current.cancel());

    expect(result.current).toMatchObject({ isCancelling: false, isRefused: false, cancelCount: 1 });
    expect(onCancelled).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(postQueryOptions(PENDING_ID).queryKey)).toMatchObject({
      status: 'pending_review',
    });
    expect(toasts).toEqual([
      { message: 'Décision annulée\u00a0: la publication est de nouveau à valider.' },
    ]);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
    const { items } = await getPostHistory(PENDING_ID);
    expect(items.map(({ kind }) => kind)).toEqual(['submitted', 'created']);
  });

  it('waits while the cancellation is on its way', async () => {
    let answer: ((response: Response) => void) | undefined;
    server.use(
      http.post(
        CANCEL_ROUTE,
        () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      ),
    );
    const { result } = renderCancellation();

    let sending: Promise<void> = Promise.resolve();
    act(() => {
      sending = result.current.cancel();
    });
    await vi.waitFor(() => {
      expect(answer).toBeDefined();
    });

    expect(result.current.isCancelling).toBe(true);
    await act(async () => {
      answer?.(HttpResponse.json({}, { status: 503 }));
      await sending;
    });
    expect(result.current.isCancelling).toBe(false);
  });

  it('reads the posts again, then tells that it is too late, without a toast', async () => {
    server.use(
      http.post(CANCEL_ROUTE, () =>
        problemResponse({ problem: MOCK_REVIEW_PROBLEMS.decisionNotCancellable }),
      ),
    );
    const onCancelled = vi.fn();
    const { result, toasts, queryClient } = renderCancellation(onCancelled);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(() => result.current.cancel());

    expect(result.current).toMatchObject({ isCancelling: false, isRefused: true, cancelCount: 0 });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
    expect(onCancelled).not.toHaveBeenCalled();
    expect(toasts).toEqual([]);
  });

  it.each([
    ['the API cannot be reached', () => HttpResponse.error()],
    ['the server fails', () => HttpResponse.json({}, { status: 503 })],
  ])('offers to try again when %s, then cancels', async (_case, answer) => {
    server.use(http.post(CANCEL_ROUTE, answer, { once: true }));
    const { result, toasts } = renderCancellation();
    await approvePost({ postId: PENDING_ID });

    await act(() => result.current.cancel());

    expect(result.current).toMatchObject({ isCancelling: false, isRefused: false, cancelCount: 0 });
    expect(toasts).toEqual([
      {
        tone: 'error',
        message: 'Impossible d’annuler la décision. Réessayez dans un instant.',
        actionLabel: 'Réessayer',
        onAction: expect.any(Function) as unknown,
      },
    ]);

    act(() => {
      toasts[0]?.onAction?.();
    });
    await waitFor(() => {
      expect(result.current.cancelCount).toBe(1);
    });
  });
});
