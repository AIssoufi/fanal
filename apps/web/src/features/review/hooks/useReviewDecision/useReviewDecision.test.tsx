import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { postQueryOptions } from '../../../../api/posts';
import { getPostHistory } from '../../../../api/reviews';
import { ToastContext } from '../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../components/ToastProvider/types';
import { problemResponse } from '../../../../mocks/auth/responses';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { MOCK_REVIEW_PROBLEMS } from '../../../../mocks/reviews/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import type { ReviewVerdict } from '../../types';
import { useReviewDecision } from './useReviewDecision';

/** Time of the tests: Friday 4 December 2026, 10:00 in Paris, before the planned dates. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of "Nouvelles suspensions", which Hugo Martin submitted. */
const PENDING_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review')?.id ?? '';

/** Parameters of {@link renderDecision}. */
interface RenderDecisionParams {
  /** Called once the API took a decision. */
  onDecided?: (verdict: ReviewVerdict) => void;
  /** Name of the member who submitted the post. */
  submitterName?: string;
  /** Decision of the history that the admin may still cancel. */
  savedVerdict?: ReviewVerdict;
}

/**
 * Renders the hook in a data layer of its own, with toasts that the test reads.
 *
 * @returns The hook, the toasts it showed and the query client.
 */
function renderDecision({ onDecided, submitterName, savedVerdict }: RenderDecisionParams = {}) {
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

  const view = renderHook(
    () => useReviewDecision({ postId: PENDING_ID, submitterName, onDecided, savedVerdict }),
    {
      wrapper: Wrapper,
    },
  );
  return { ...view, toasts, queryClient };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useReviewDecision', () => {
  it('starts without a decision', () => {
    const { result } = renderDecision();

    expect(result.current).toMatchObject({
      verdict: undefined,
      isSaved: false,
      isDeciding: false,
      isCommentRefused: false,
    });
  });

  it('starts from the decision of the history, until it is forgotten', () => {
    const { result } = renderDecision({ savedVerdict: 'changes_requested' });

    expect(result.current).toMatchObject({ verdict: 'changes_requested', isSaved: true });

    act(() => {
      result.current.forget();
    });

    expect(result.current).toMatchObject({ verdict: undefined, isSaved: false });
  });

  it('tells a new decision apart from the one of the history', async () => {
    const { result } = renderDecision({ savedVerdict: 'approved' });

    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));

    expect(result.current).toMatchObject({ verdict: 'approved', isSaved: false });
  });

  it('approves the post with the comment, keeps it in the cache and reads the lists again', async () => {
    const { result, toasts, queryClient } = renderDecision();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(() => result.current.decide({ verdict: 'approved', comment: ' Parfait. ' }));

    expect(result.current.verdict).toBe('approved');
    expect(result.current.isDeciding).toBe(false);
    expect(queryClient.getQueryData(postQueryOptions(PENDING_ID).queryKey)).toMatchObject({
      status: 'scheduled',
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
    const { items } = await getPostHistory(PENDING_ID);
    expect(items[0]).toMatchObject({ kind: 'approved', comment: 'Parfait.' });
    expect(toasts).toEqual([]);
  });

  it('tells the decision once the API took it, before the lists are read again', async () => {
    const heard: string[] = [];
    const { result, queryClient } = renderDecision({
      onDecided: (verdict) => {
        heard.push(`${verdict}:${String(queryClient.isFetching())}`);
      },
    });

    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));
    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));

    expect(heard).toEqual(['approved:0']);
  });

  it('tells no decision that the API refused', async () => {
    const onDecided = vi.fn();
    const { result } = renderDecision({ onDecided });

    await act(() => result.current.decide({ verdict: 'changes_requested', comment: '  ' }));

    expect(onDecided).not.toHaveBeenCalled();
  });

  it('forgets the decision once cancelled, so that the form comes back', async () => {
    const { result } = renderDecision();
    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));

    act(() => {
      result.current.forget();
    });

    expect(result.current.verdict).toBeUndefined();
  });

  it('forgets nothing before a decision', () => {
    const { result } = renderDecision();

    act(() => {
      result.current.forget();
    });

    expect(result.current.verdict).toBeUndefined();
  });

  it('asks for changes with the comment', async () => {
    const { result, queryClient } = renderDecision();

    await act(() =>
      result.current.decide({ verdict: 'changes_requested', comment: 'Ajoutez le prix.' }),
    );

    expect(result.current.verdict).toBe('changes_requested');
    expect(queryClient.getQueryData(postQueryOptions(PENDING_ID).queryKey)).toMatchObject({
      status: 'changes_requested',
    });
  });

  it('asks the comment again when the API refuses it, without a toast', async () => {
    const { result, toasts } = renderDecision();

    await act(() => result.current.decide({ verdict: 'changes_requested', comment: '  ' }));

    expect(result.current).toMatchObject({ verdict: undefined, isCommentRefused: true });
    expect(toasts).toEqual([]);

    await act(() =>
      result.current.decide({ verdict: 'changes_requested', comment: 'Ajoutez le prix.' }),
    );
    expect(result.current).toMatchObject({
      verdict: 'changes_requested',
      isCommentRefused: false,
    });
  });

  it.each([
    [
      'decided by another admin',
      () => problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotPendingReview }),
      'Cette publication a déjà reçu une décision. Rechargez la page pour la voir.',
    ],
    [
      'gone',
      () => problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound }),
      'Cette publication a déjà reçu une décision. Rechargez la page pour la voir.',
    ],
    [
      'past its date',
      () =>
        problemResponse({
          problem: MOCK_POST_PROBLEMS.invalidRequest,
          errors: [{ field: 'scheduled_at', code: 'past_date' }],
        }),
      'Sa date prévue est passée. Demandez des modifications pour que l’auteur choisisse une nouvelle date.',
    ],
    [
      'not ready to go out',
      () =>
        problemResponse({
          problem: MOCK_POST_PROBLEMS.invalidRequest,
          errors: [{ field: 'body', code: 'no_text' }],
        }),
      'Cette publication ne peut pas partir telle quelle\u00a0: demandez des modifications.',
    ],
  ])('tells a post %s and reads the posts again', async (_case, answer, message) => {
    server.use(http.post(apiUrl('/posts/{post_id}/approve'), answer));
    const { result, toasts, queryClient } = renderDecision();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));

    expect(result.current.verdict).toBeUndefined();
    expect(toasts).toEqual([{ message }]);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
  });

  it('names the member who submitted in the message of a past date', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/approve'), () =>
        problemResponse({
          problem: MOCK_POST_PROBLEMS.invalidRequest,
          errors: [{ field: 'scheduled_at', code: 'past_date' }],
        }),
      ),
    );
    const { result, toasts } = renderDecision({ submitterName: 'Hugo Martin' });

    await act(() => result.current.decide({ verdict: 'approved', comment: '' }));

    expect(toasts).toEqual([
      {
        message:
          'Sa date prévue est passée. Demandez des modifications pour que Hugo Martin choisisse une nouvelle date.',
      },
    ]);
  });

  it('offers to try again when the API cannot be reached, then decides', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/approve'), () => HttpResponse.error(), { once: true }),
    );
    const { result, toasts } = renderDecision();

    await act(() => result.current.decide({ verdict: 'approved', comment: 'Parfait.' }));

    expect(result.current.verdict).toBeUndefined();
    expect(toasts).toEqual([
      expect.objectContaining({
        tone: 'error',
        message: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
        actionLabel: 'Réessayer',
      }),
    ]);

    const [toast] = toasts;
    act(() => {
      toast?.onAction?.();
    });

    await waitFor(() => {
      expect(result.current.verdict).toBe('approved');
    });
    expect(toasts).toHaveLength(1);
  });

  it('tells that a decision is on its way', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(apiUrl('/posts/{post_id}/approve'), async () => {
        await gate;
        return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotPendingReview });
      }),
    );
    const { result } = renderDecision();

    let deciding: Promise<void> = Promise.resolve();
    act(() => {
      deciding = result.current.decide({ verdict: 'approved', comment: '' });
    });
    await waitFor(() => {
      expect(result.current.isDeciding).toBe(true);
    });

    await act(async () => {
      release();
      await deciding;
    });
    expect(result.current).toMatchObject({ isDeciding: false, verdict: undefined });
  });
});
