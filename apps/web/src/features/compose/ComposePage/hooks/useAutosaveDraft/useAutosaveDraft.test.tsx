import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastContext } from '../../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../../components/ToastProvider/types';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../../../mocks/accounts/constants';
import { mockPostsState } from '../../../../../mocks/posts/state';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createTestQueryClient } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { composeDraftStore } from '../../../store/composeDraftStore';
import { AUTOSAVE_DELAY_MS } from './constants';
import { useAutosaveDraft, type UseAutosaveDraftParams } from './useAutosaveDraft';

/** Part of the quiet time, which a change interrupts. */
const PART_OF_DELAY_MS = AUTOSAVE_DELAY_MS - 200;

/** Requests that reached the routes of the posts, by method, such as `POST`. */
let postRequests: string[] = [];

/**
 * Counts each request of a test that reaches the `/posts` routes.
 *
 * @param event Request that MSW receives.
 */
function countPostRequest({ request }: { request: Request }): void {
  if (new URL(request.url).pathname.startsWith('/posts')) {
    postRequests.push(request.method);
  }
}

/**
 * Renders the hook in a data layer of its own, with a draft in progress and toasts that the test
 * reads.
 *
 * @param params Options of the hook.
 * @returns The hook, the toasts it showed and the query client.
 */
function renderAutosave(params?: UseAutosaveDraftParams) {
  openTestSession();
  composeDraftStore.getState().startDraft({ ownerId: 'camille' });
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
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

  const view = renderHook(() => useAutosaveDraft(params), { wrapper: Wrapper });
  return { ...view, toasts, invalidate, queryClient };
}

/**
 * Types a text in the draft in progress.
 *
 * @param body New text.
 */
function type(body: string): void {
  act(() => {
    composeDraftStore.getState().changeBody(body);
  });
}

/**
 * Lets time pass, with the requests and renders it starts.
 *
 * @param ms Time to let pass, in milliseconds.
 */
async function wait(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/**
 * Gives the draft in progress, which a test expects.
 *
 * @returns The draft of the store.
 */
function currentDraft() {
  const { draft } = composeDraftStore.getState();
  if (!draft) {
    throw new Error('No draft in progress.');
  }
  return draft;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  postRequests = [];
  server.events.on('request:start', countPostRequest);
});

afterEach(() => {
  server.events.removeListener('request:start', countPostRequest);
  vi.useRealTimers();
});

describe('useAutosaveDraft', () => {
  it('sends nothing for a draft that nobody touched', async () => {
    renderAutosave();

    await wait(AUTOSAVE_DELAY_MS * 2);

    expect(postRequests).toEqual([]);
  });

  it('writes the draft one second after the last change, then tells its id', async () => {
    const onCreated = vi.fn();
    const { invalidate } = renderAutosave({ onCreated });

    type('Nos suspensions');
    await wait(PART_OF_DELAY_MS);
    type('Nos suspensions arrivent');
    await wait(PART_OF_DELAY_MS);
    expect(postRequests).toEqual([]);

    await wait(AUTOSAVE_DELAY_MS);

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledTimes(1);
    });
    expect(postRequests).toEqual(['POST']);
    const { postId } = currentDraft();
    expect(onCreated).toHaveBeenCalledWith(postId);
    expect(mockPostsState.savedPosts.get(postId ?? '')?.body).toBe('Nos suspensions arrivent');
    expect(currentDraft()).toMatchObject({ revision: 2, savedRevision: 2 });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts'] });
  });

  it('changes the draft once written, without writing a second one', async () => {
    const onCreated = vi.fn();
    renderAutosave({ onCreated });
    type('Premier jet');
    await wait(AUTOSAVE_DELAY_MS);
    await waitFor(() => {
      expect(onCreated).toHaveBeenCalled();
    });

    act(() => {
      composeDraftStore.getState().toggleAccount(MOCK_SOCIAL_ACCOUNTS.linkedin);
    });
    await wait(AUTOSAVE_DELAY_MS);

    await waitFor(() => {
      expect(postRequests).toEqual(['POST', 'PATCH']);
    });
    const saved = mockPostsState.savedPosts.get(currentDraft().postId ?? '');
    expect(saved?.networks).toEqual(['linkedin']);
    expect(onCreated).toHaveBeenCalledTimes(1);
  });

  it('saves nothing when it may not', async () => {
    renderAutosave({ enabled: false });

    type('Lecture seule');
    await wait(AUTOSAVE_DELAY_MS * 2);

    expect(postRequests).toEqual([]);
  });

  it('tells a failure once, then saves again when asked', async () => {
    server.use(
      http.post(apiUrl('/posts'), () => HttpResponse.json({}, { status: 503 }), { once: true }),
    );
    const { toasts } = renderAutosave();
    type('Perdu ?');
    await wait(AUTOSAVE_DELAY_MS);

    await waitFor(() => {
      expect(toasts).toHaveLength(1);
    });
    expect(toasts[0]).toMatchObject({
      tone: 'error',
      message: 'Impossible d’enregistrer le brouillon.',
      actionLabel: 'Réessayer',
    });
    await wait(AUTOSAVE_DELAY_MS * 3);
    expect(postRequests).toEqual(['POST']);

    act(() => {
      toasts[0]?.onAction?.();
    });

    await waitFor(() => {
      expect(currentDraft().postId).not.toBeNull();
    });
    expect(postRequests).toEqual(['POST', 'POST']);
    expect(toasts).toHaveLength(1);
  });

  it('tries again on the next change after a failure', async () => {
    server.use(
      http.post(apiUrl('/posts'), () => HttpResponse.json({}, { status: 503 }), { once: true }),
    );
    const { toasts } = renderAutosave();
    type('Premier essai');
    await wait(AUTOSAVE_DELAY_MS);
    await waitFor(() => {
      expect(toasts).toHaveLength(1);
    });

    type('Second essai');
    await wait(AUTOSAVE_DELAY_MS);

    await waitFor(() => {
      expect(currentDraft().savedRevision).toBe(2);
    });
  });

  it('saves at once as the user leaves, without telling a new address', async () => {
    const onCreated = vi.fn();
    const { result } = renderAutosave({ onCreated });
    type('Je pars');

    let saved = false;
    await act(async () => {
      saved = await result.current.saveNow();
    });

    expect(saved).toBe(true);
    expect(postRequests).toEqual(['POST']);
    expect(currentDraft().postId).not.toBeNull();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('writes an untouched new draft when the user saves it', async () => {
    const { result } = renderAutosave();

    await act(async () => {
      await result.current.saveNow();
    });

    expect(postRequests).toEqual(['POST']);
  });

  it('sends nothing more when everything is saved', async () => {
    const { result } = renderAutosave();
    act(() => {
      composeDraftStore.getState().markSaved({ postId: 'deja-la', revision: 0 });
    });

    let saved = false;
    await act(async () => {
      saved = await result.current.saveNow();
    });

    expect(saved).toBe(true);
    expect(postRequests).toEqual([]);
  });

  it('resolves false when saving at once fails', async () => {
    server.use(http.post(apiUrl('/posts'), () => HttpResponse.error()));
    const { result, toasts } = renderAutosave();

    let saved = true;
    await act(async () => {
      saved = await result.current.saveNow();
    });

    expect(saved).toBe(false);
    expect(toasts[0]?.tone).toBe('error');
  });
});
