import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ACCOUNTS_QUERY_KEY, POSTS_QUERY_KEY } from '../../../../api/constants';
import type { AccountListResponse, AccountResponse } from '../../../../api/types';
import { ToastContext } from '../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../components/ToastProvider/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { MOCK_DEMO_LOCKS } from '../../../../mocks/auth/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { openDemoAdminTestSession, openTestSession } from '../../../../test/session';
import { useDisconnectAccount, type UseDisconnectAccountParams } from './useDisconnectAccount';

/**
 * Returns the Facebook page of Maison Lumen, which has 6 scheduled posts.
 *
 * @returns The account of the mocks.
 */
function findFacebook(): AccountResponse {
  const account = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
  if (!account) {
    throw new Error('The mocks have no Facebook account.');
  }
  return account;
}

/** Facebook page of Maison Lumen. */
const FACEBOOK = findFacebook();

/** Toast of a disconnection that is done. */
const DONE = 'Compte déconnecté\u00a0: Fanal ne publie plus sur ce compte.';

/** Message of a disconnection that failed. */
const FAILED = 'Le compte n’a pas pu être déconnecté. Réessayez.';

/**
 * Renders the hook with a session on the mocks, the accounts in the cache and toasts that the
 * test reads.
 *
 * @param params The account and what to do once it is disconnected.
 * @returns The hook, the toasts it showed, the spy of the invalidations and the query client.
 */
function renderDisconnect(params: UseDisconnectAccountParams = { account: FACEBOOK }) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY, { items: [...MOCK_ACCOUNTS] });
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
        <ToastContext value={toastApi}>{children}</ToastContext>
      </QueryClientProvider>
    );
  }

  const view = renderHook(() => useDisconnectAccount(params), { wrapper: Wrapper });
  return { ...view, toasts, invalidate, queryClient };
}

/**
 * Reads the ids of the accounts in the cache.
 *
 * @param queryClient Query client of the test.
 * @returns The ids, in their order.
 */
function cachedIds(queryClient: ReturnType<typeof createTestQueryClient>): string[] {
  const list = queryClient.getQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY);
  return list?.items.map(({ id }) => id) ?? [];
}

describe('useDisconnectAccount', () => {
  it('starts idle, without an error', () => {
    const { result } = renderDisconnect();

    expect(result.current.isDisconnecting).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it('disconnects the account, takes it out of the list, then leaves the settings', async () => {
    const onDisconnected = vi.fn();
    const accountIds: unknown[] = [];
    server.use(
      http.delete(apiUrl('/accounts/{account_id}'), ({ params }) => {
        accountIds.push(params.account_id);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { result, toasts, invalidate, queryClient } = renderDisconnect({
      account: FACEBOOK,
      onDisconnected,
    });

    await act(() => result.current.disconnect());

    expect(accountIds).toEqual([FACEBOOK.id]);
    expect(cachedIds(queryClient)).not.toContain(FACEBOOK.id);
    expect(cachedIds(queryClient)).toHaveLength(4);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ACCOUNTS_QUERY_KEY });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
    expect(toasts).toEqual([{ message: DONE }]);
    expect(onDisconnected).toHaveBeenCalledOnce();
    expect(result.current.isDisconnecting).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it('tells that it is on its way until the API answers', async () => {
    let answer: (() => void) | undefined;
    server.use(
      http.delete(
        apiUrl('/accounts/{account_id}'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(new HttpResponse(null, { status: 204 }));
            };
          }),
      ),
    );
    const { result } = renderDisconnect();

    let disconnection: Promise<void> | undefined;
    act(() => {
      disconnection = result.current.disconnect();
    });

    await waitFor(() => {
      expect(answer).toBeDefined();
    });
    expect(result.current.isDisconnecting).toBe(true);
    answer?.();
    await act(() => disconnection);
    expect(result.current.isDisconnecting).toBe(false);
  });

  it('counts an account disconnected already as done', async () => {
    const onDisconnected = vi.fn();
    server.use(
      http.delete(apiUrl('/accounts/{account_id}'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/account-not-found',
            title: 'Not found',
            status: 404,
          },
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const { result, toasts, queryClient } = renderDisconnect({ account: FACEBOOK, onDisconnected });

    await act(() => result.current.disconnect());

    expect(cachedIds(queryClient)).not.toContain(FACEBOOK.id);
    expect(toasts).toEqual([{ message: DONE }]);
    expect(onDisconnected).toHaveBeenCalledOnce();
    expect(result.current.error).toBeUndefined();
  });

  it('keeps the account and tells the failure, then clears it on the next try', async () => {
    const onDisconnected = vi.fn();
    server.use(
      http.delete(apiUrl('/accounts/{account_id}'), () => HttpResponse.json({}, { status: 503 })),
    );
    const { result, toasts, invalidate, queryClient } = renderDisconnect({
      account: FACEBOOK,
      onDisconnected,
    });

    await act(() => result.current.disconnect());

    expect(result.current.error).toBe(FAILED);
    expect(cachedIds(queryClient)).toContain(FACEBOOK.id);
    expect(invalidate).not.toHaveBeenCalled();
    expect(toasts).toEqual([]);
    expect(onDisconnected).not.toHaveBeenCalled();

    server.use(http.delete(apiUrl('/accounts/{account_id}'), () => HttpResponse.error()));
    let disconnection: Promise<void> | undefined;
    act(() => {
      disconnection = result.current.disconnect();
    });

    expect(result.current.error).toBeUndefined();
    await act(() => disconnection);
    expect(result.current.error).toBe(FAILED);
  });

  it('sends nothing without an account', async () => {
    const onRequest = vi.fn();
    server.events.on('request:start', onRequest);
    const onDisconnected = vi.fn();
    const { result, toasts } = renderDisconnect({ onDisconnected });

    await act(() => result.current.disconnect());

    expect(onRequest).not.toHaveBeenCalled();
    expect(onDisconnected).not.toHaveBeenCalled();
    expect(toasts).toEqual([]);
    server.events.removeListener('request:start', onRequest);
  });

  it('works without any parameter', async () => {
    const { result } = renderDisconnect({});

    await act(() => result.current.disconnect());

    expect(result.current.error).toBeUndefined();
  });

  it('leaves the settings and tells why the demo refuses the disconnection', async () => {
    const onDisconnected = vi.fn();
    const onLocked = vi.fn();
    const { result, toasts, queryClient } = renderDisconnect({
      account: FACEBOOK,
      onDisconnected,
      onLocked,
    });
    await openDemoAdminTestSession();

    await act(async () => {
      await result.current.disconnect();
    });

    expect(toasts).toMatchObject([
      { tone: 'error', message: MOCK_DEMO_LOCKS.networks, actionLabel: 'Fermer' },
    ]);
    expect(onLocked).toHaveBeenCalledOnce();
    expect(onDisconnected).not.toHaveBeenCalled();
    expect(cachedIds(queryClient)).toContain(FACEBOOK.id);
    expect(result.current.isDisconnecting).toBe(false);
    expect(result.current.error).toBeUndefined();
  });
});
