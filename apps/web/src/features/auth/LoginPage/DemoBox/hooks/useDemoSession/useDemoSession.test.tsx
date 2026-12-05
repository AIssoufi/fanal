import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { MEMBERS_QUERY_KEY } from '../../../../../../api/constants';
import { sessionStore } from '../../../../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../../../../mocks/auth/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { composeDraftStore } from '../../../../../compose/store/composeDraftStore';
import { type UseDemoSessionParams, useDemoSession } from './useDemoSession';

/** Problem of a demo without data, as the API answers it. */
const DEMO_UNAVAILABLE = {
  type: 'https://fanal.issoufi.fr/problems/demo-unavailable',
  title: 'Demo unavailable',
  status: 503,
};

/**
 * Renders the hook with its own data layer, which holds the team of another account, and a draft
 * of that account in the editor.
 *
 * @param params Parameters of the hook.
 * @returns The result of the hook and the client of the data layer.
 */
function renderDemoSession(params?: UseDemoSessionParams) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(MEMBERS_QUERY_KEY, { items: [] });
  composeDraftStore.getState().startDraft({ ownerId: DEMO_ACCOUNT.id });
  const { result } = renderHook(() => useDemoSession(params), {
    wrapper: createQueryWrapper(queryClient),
  });
  return { result, queryClient };
}

/**
 * Makes `POST /auth/demo` wait until the test lets it go, then answer as the mocks do.
 *
 * @returns Lets the request go, and counts the requests that arrived.
 */
function holdDemoRequests() {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const counter = { count: 0 };
  server.use(
    http.post(apiUrl('/auth/demo'), async () => {
      counter.count += 1;
      await released;
      return undefined;
    }),
  );
  return { release, counter };
}

describe('useDemoSession', () => {
  it('waits for a click, without error', () => {
    const { result } = renderDemoSession();

    expect(result.current.isOpening).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it('opens the demo session without "Rester connecté" and forgets the other account', async () => {
    const onOpened = vi.fn();
    const { result, queryClient } = renderDemoSession({ onOpened });

    await act(() => result.current.open());

    expect(sessionStore.getState().session).toMatchObject({
      user: { email: 'demo@maisonlumen.fr', name: 'Visiteur Démo' },
      workspace: { name: 'Maison Lumen', role: 'editor', requires_review: false },
      remember: false,
    });
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
    expect(composeDraftStore.getState().draft).toBeNull();
    expect(onOpened).toHaveBeenCalledOnce();
    expect(result.current.error).toBeUndefined();
  });

  it('opens the demo without onOpened', async () => {
    const { result } = renderDemoSession();

    await act(() => result.current.open());

    expect(sessionStore.getState().session?.user.name).toBe('Visiteur Démo');
    expect(result.current.isOpening).toBe(false);
  });

  it('is opening until the API answers, and sends one request for two clicks', async () => {
    const onOpened = vi.fn();
    const { release, counter } = holdDemoRequests();
    const { result } = renderDemoSession({ onOpened });

    let first = Promise.resolve();
    act(() => {
      first = result.current.open();
      void result.current.open();
    });
    await waitFor(() => {
      expect(counter.count).toBe(1);
    });
    expect(result.current.isOpening).toBe(true);
    expect(sessionStore.getState().session).toBeNull();

    release();
    await act(() => first);

    expect(counter.count).toBe(1);
    expect(onOpened).toHaveBeenCalledOnce();
  });

  it('keeps the other account and tells a demo without data, then lets the user try again', async () => {
    server.use(
      http.post(apiUrl('/auth/demo'), () => HttpResponse.json(DEMO_UNAVAILABLE, { status: 503 })),
    );
    const onOpened = vi.fn();
    const { result, queryClient } = renderDemoSession({ onOpened });

    await act(() => result.current.open());

    expect(result.current.error).toBe('unavailable');
    expect(result.current.isOpening).toBe(false);
    expect(sessionStore.getState().session).toBeNull();
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toEqual({ items: [] });
    expect(composeDraftStore.getState().draft).not.toBeNull();
    expect(onOpened).not.toHaveBeenCalled();

    server.resetHandlers();
    await act(() => result.current.open());

    expect(result.current.error).toBeUndefined();
    expect(onOpened).toHaveBeenCalledOnce();
  });

  it('forgets the last error as soon as a new try starts', async () => {
    server.use(http.post(apiUrl('/auth/demo'), () => HttpResponse.error()));
    const { result } = renderDemoSession();
    await act(() => result.current.open());
    expect(result.current.error).toBe('failed');
    const { release } = holdDemoRequests();

    act(() => {
      void result.current.open();
    });

    expect(result.current.error).toBeUndefined();
    expect(result.current.isOpening).toBe(true);
    release();
    await waitFor(() => {
      expect(result.current.isOpening).toBe(false);
    });
  });

  it.each([
    ['tooMany', () => new HttpResponse(null, { status: 429, headers: { 'Retry-After': '3600' } })],
    ['failed', () => HttpResponse.json({ status: 500 }, { status: 500 })],
    ['failed', () => new HttpResponse(null, { status: 503 })],
    ['failed', () => HttpResponse.error()],
  ])('tells %s for an answer of the API', async (expected, answer) => {
    server.use(http.post(apiUrl('/auth/demo'), answer));
    const { result } = renderDemoSession();

    await act(() => result.current.open());

    expect(result.current.error).toBe(expected);
    expect(result.current.isOpening).toBe(false);
    expect(sessionStore.getState().session).toBeNull();
  });

  it('can open the demo again when leaving the page failed', async () => {
    const onOpened = vi.fn().mockRejectedValueOnce(new Error('navigation failed'));
    const { result } = renderDemoSession({ onOpened });

    await act(() => expect(result.current.open()).rejects.toThrow('navigation failed'));

    expect(result.current.isOpening).toBe(false);
    await act(() => result.current.open());
    expect(onOpened).toHaveBeenCalledTimes(2);
  });
});
