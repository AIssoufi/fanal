import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { postQueryOptions } from '../../../../../api/posts';
import { ToastContext } from '../../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../../components/ToastProvider/types';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../../../mocks/accounts/constants';
import { problemResponse } from '../../../../../mocks/auth/responses';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createTestQueryClient } from '../../../../../test/query';
import { openReviewedEditorTestSession, openTestSession } from '../../../../../test/session';
import { composeDraftStore } from '../../../store/composeDraftStore';
import { usePublishPost, type UsePublishPostParams } from './usePublishPost';

/** Time of the tests: Friday 4 December 2026, 10:00 in Paris. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of the draft "Live depuis l’atelier" of the mocks, on YouTube and TikTok. */
const LIVE_ID = MOCK_POST_SEEDS[1]?.id ?? '';

/** Networks of the draft of the tests. */
const NETWORKS = ['youtube', 'tiktok'] as const;

/** Requests that reached the sending routes, by path. */
let sendingRequests: string[] = [];

/**
 * Counts each request of a test that reaches a sending route.
 *
 * @param event Request that MSW receives.
 */
function countSendingRequest({ request }: { request: Request }): void {
  const { pathname } = new URL(request.url);
  const isSending = ['/schedule', '/publish-now', '/submit'].some((route) =>
    pathname.endsWith(route),
  );
  if (isSending) {
    sendingRequests.push(pathname);
  }
}

/** Starts the saved draft "Live depuis l’atelier", planned on 17 December at 17 h 30. */
function startLiveDraft(): void {
  composeDraftStore.getState().startDraft({
    ownerId: 'camille',
    post: {
      id: LIVE_ID,
      body: 'Rendez-vous jeudi 17 décembre à 17 h 30.',
      accountIds: [MOCK_SOCIAL_ACCOUNTS.youtube, MOCK_SOCIAL_ACCOUNTS.tiktok],
      scheduledDate: '2026-12-17',
      scheduledTime: '17:30',
    },
  });
}

/**
 * Renders the hook in a data layer of its own, with toasts that the test reads.
 *
 * @param params Options of the hook; a saving that succeeds by default.
 * @returns The hook, the toasts it showed and the query client.
 */
function renderPublish(params: UsePublishPostParams = { saveNow: () => Promise.resolve(true) }) {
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

  const view = renderHook(() => usePublishPost(params), { wrapper: Wrapper });
  return { ...view, toasts, queryClient };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  sendingRequests = [];
  server.events.on('request:start', countSendingRequest);
});

afterEach(() => {
  server.events.removeListener('request:start', countSendingRequest);
  vi.useRealTimers();
});

describe('usePublishPost', () => {
  it('schedules a draft that lacks nothing, then forgets it', async () => {
    startLiveDraft();
    const saveNow = vi.fn(() => Promise.resolve(true));
    const { result, queryClient } = renderPublish({ saveNow, timeZone: 'Europe/Paris' });

    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    expect(saveNow).toHaveBeenCalledTimes(1);
    expect(result.current.sent).toMatchObject({
      mode: 'schedule',
      post: { id: LIVE_ID, status: 'scheduled', scheduled_at: '2026-12-17T16:30:00Z' },
    });
    expect(queryClient.getQueryData(postQueryOptions(LIVE_ID).queryKey)).toMatchObject({
      status: 'scheduled',
    });
    expect(composeDraftStore.getState().draft).toBeNull();
    expect(result.current.isPublishing).toBe(false);
  });

  it('publishes a draft now, without a planned date', async () => {
    startLiveDraft();
    composeDraftStore.getState().changeScheduledDate('');
    const { result } = renderPublish();

    await act(() => result.current.publish({ mode: 'now', networks: NETWORKS }));

    expect(sendingRequests).toEqual([`/posts/${LIVE_ID}/publish-now`]);
    expect(result.current.sent?.post.scheduled_at).toBe(NOW.toISOString());
  });

  it('submits the draft of an editor whose posts go through a review, instead of scheduling it', async () => {
    startLiveDraft();
    const { result, queryClient } = renderPublish({
      saveNow: () => Promise.resolve(true),
      requiresReview: true,
    });
    await openReviewedEditorTestSession();

    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    expect(sendingRequests).toEqual([`/posts/${LIVE_ID}/submit`]);
    expect(result.current.sent).toMatchObject({
      mode: 'submit',
      post: { id: LIVE_ID, status: 'pending_review', scheduled_at: '2026-12-17T16:30:00Z' },
    });
    expect(queryClient.getQueryData(postQueryOptions(LIVE_ID).queryKey)).toMatchObject({
      status: 'pending_review',
    });
    expect(composeDraftStore.getState().draft).toBeNull();
  });

  it('asks a planned date ahead before submitting', async () => {
    startLiveDraft();
    composeDraftStore.getState().changeScheduledDate('');
    const { result } = renderPublish({
      saveNow: () => Promise.resolve(true),
      requiresReview: true,
    });

    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    expect(result.current.issues).toEqual({ scheduled_at: 'Choisissez une date et une heure.' });
    expect(sendingRequests).toEqual([]);
  });

  it('tells what the post lacks without saving nor sending it', async () => {
    composeDraftStore.getState().startDraft({ ownerId: 'camille' });
    composeDraftStore.getState().changeScheduledDate('2026-12-03');
    const saveNow = vi.fn(() => Promise.resolve(true));
    const { result } = renderPublish({ saveNow });

    await act(() => result.current.publish({ mode: 'schedule', networks: [] }));

    expect(result.current.issues).toEqual({
      account_ids: 'Choisissez au moins un compte.',
      body: 'Écrivez le texte de la publication.',
      scheduled_at: 'Cette heure est passée. Choisissez une date et une heure à venir.',
    });
    expect(saveNow).not.toHaveBeenCalled();
    expect(sendingRequests).toEqual([]);
    expect(result.current.sent).toBeNull();
  });

  it('counts the signature of the accounts in the limit, without sending', async () => {
    composeDraftStore.getState().startDraft({ ownerId: 'camille' });
    composeDraftStore.getState().changeBody('a'.repeat(280 - 7));
    composeDraftStore.getState().changeMode('now');
    const saveNow = vi.fn(() => Promise.resolve(true));
    const { result } = renderPublish({ saveNow });

    await act(() =>
      result.current.publish({ mode: 'now', networks: ['x'], signatures: { x: ['Lumen!'] } }),
    );

    expect(result.current.issues.body?.replace(/\s/gu, ' ')).toBe(
      'Texte trop long pour X : retirez 1 caractère ou découpez-le en fil.',
    );
    expect(saveNow).not.toHaveBeenCalled();
    expect(sendingRequests).toEqual([]);
  });

  it('forgets what the post lacked once the draft or its mode changes', async () => {
    composeDraftStore.getState().startDraft({ ownerId: 'camille' });
    composeDraftStore.getState().changeMode('now');
    const { result } = renderPublish();
    await act(() => result.current.publish({ mode: 'now', networks: [] }));
    expect(result.current.issues.body).toBe('Écrivez le texte de la publication.');

    act(() => {
      composeDraftStore.getState().changeMode('schedule');
    });
    expect(result.current.issues).toEqual({});

    act(() => {
      composeDraftStore.getState().changeMode('now');
    });
    await act(() => result.current.publish({ mode: 'now', networks: [] }));
    act(() => {
      composeDraftStore.getState().changeBody('Un texte');
    });
    expect(result.current.issues).toEqual({});
  });

  it('tells under the fields what the API refuses', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/schedule'), () =>
        problemResponse({
          problem: MOCK_POST_PROBLEMS.invalidRequest,
          errors: [{ field: 'account_ids', code: 'no_account' }],
        }),
      ),
    );
    startLiveDraft();
    const { result, toasts } = renderPublish();

    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    expect(result.current.issues).toEqual({ account_ids: 'Choisissez au moins un compte.' });
    expect(toasts).toEqual([]);
    expect(composeDraftStore.getState().draft).not.toBeNull();
  });

  it('tells another refusal in a toast, which sends again', async () => {
    server.use(
      http.post(
        apiUrl('/posts/{post_id}/publish-now'),
        () => HttpResponse.json({}, { status: 503 }),
        {
          once: true,
        },
      ),
    );
    startLiveDraft();
    const { result, toasts } = renderPublish();

    await act(() => result.current.publish({ mode: 'now', networks: NETWORKS }));

    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toMatchObject({
      tone: 'error',
      message: 'Impossible d’envoyer la publication.',
      actionLabel: 'Réessayer',
    });
    expect(result.current.sent).toBeNull();
    expect(result.current.isPublishing).toBe(false);

    await act(async () => {
      toasts[0]?.onAction?.();
      await vi.waitFor(() => {
        expect(sendingRequests).toHaveLength(2);
      });
    });

    await vi.waitFor(() => {
      expect(result.current.sent?.mode).toBe('now');
    });
  });

  it('sends nothing when the saving fails, which tells it itself', async () => {
    startLiveDraft();
    const { result, toasts } = renderPublish({ saveNow: () => Promise.resolve(false) });

    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    expect(sendingRequests).toEqual([]);
    expect(toasts).toEqual([]);
    expect(result.current.isPublishing).toBe(false);
  });

  it('sends nothing without a draft in progress', async () => {
    const { result } = renderPublish();

    await act(() => result.current.publish({ mode: 'now', networks: NETWORKS }));

    expect(sendingRequests).toEqual([]);
    expect(result.current.issues).toEqual({});
  });

  it('closes the dialog of the post sent', async () => {
    startLiveDraft();
    const { result } = renderPublish();
    await act(() => result.current.publish({ mode: 'schedule', networks: NETWORKS }));

    act(() => {
      result.current.dismissSent();
    });

    expect(result.current.sent).toBeNull();
  });
});
