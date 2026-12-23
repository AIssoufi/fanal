import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { ACCOUNTS_QUERY_KEY } from '../../../../api/constants';
import type { AccountListResponse, AccountResponse } from '../../../../api/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../test/query';
import { openDemoAdminTestSession, openTestSession } from '../../../../test/session';
import { useAccountSettingsForm } from './useAccountSettingsForm';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/**
 * Returns the Facebook page of Maison Lumen, with the settings of the AccountSettings mockup.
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

/** Facebook page of Maison Lumen, of the AccountSettings mockup. */
const FACEBOOK = findFacebook();

/**
 * Renders the hook for the Facebook page, with a session on the mocks and the accounts in the
 * cache.
 *
 * @param account Account of the form; `null` for none.
 * @returns The result of `renderHook`, the query client and the spy of `onLocked`.
 */
function renderSettingsForm(account: AccountResponse | null = FACEBOOK) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY, { items: [...MOCK_ACCOUNTS] });
  const onLocked = vi.fn();
  const rendered = renderHook(
    () => useAccountSettingsForm({ account: account ?? undefined, onLocked }),
    { wrapper: createQueryWrapper(queryClient) },
  );
  return { ...rendered, queryClient, onLocked };
}

describe('useAccountSettingsForm', () => {
  it('fills the form from the account, not saved yet', () => {
    const { result } = renderSettingsForm();

    expect(result.current.form.getValues()).toEqual({
      name: 'Maison Lumen',
      slots: ['09:30', '12:00', '18:00'],
      signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
      requiresReview: true,
    });
    expect(result.current.isSaved).toBe(false);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.formError).toBeUndefined();
  });

  it('starts empty without an account, and sends nothing', async () => {
    const onRequest = vi.fn();
    server.events.on('request:start', onRequest);
    const { result } = renderSettingsForm(null);

    expect(result.current.form.getValues()).toEqual({
      name: '',
      slots: [],
      signature: '',
      requiresReview: false,
    });
    result.current.form.setValue('name', 'Lumen');
    await act(() => result.current.submit());

    expect(onRequest).not.toHaveBeenCalled();
    expect(result.current.isSaved).toBe(false);
    server.events.removeAllListeners();
  });

  it('saves the values, puts the account in the list, and stays saved until a change', async () => {
    const { result, queryClient } = renderSettingsForm();

    act(() => {
      result.current.form.setValue('slots', ['07:00']);
      result.current.form.setValue('signature', '  À bientôt ');
    });
    await act(() => result.current.submit());

    expect(result.current.isSaved).toBe(true);
    expect(result.current.form.getValues('signature')).toBe('À bientôt');
    const list = queryClient.getQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY);
    expect(list?.items.find(({ id }) => id === FACEBOOK.id)?.settings).toEqual({
      slots: ['07:00'],
      signature: 'À bientôt',
      requires_review: true,
    });

    act(() => {
      result.current.form.setValue('requiresReview', false);
    });

    expect(result.current.isSaved).toBe(false);
  });

  it('tells that it is sending while the API answers', async () => {
    let answer: (() => void) | undefined;
    server.use(
      http.patch(
        apiUrl('/accounts/{account_id}'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(HttpResponse.json(FACEBOOK));
            };
          }),
      ),
    );
    const { result } = renderSettingsForm();

    let sending: Promise<void> | undefined;
    act(() => {
      sending = result.current.submit();
    });
    await waitFor(() => {
      expect(result.current.isSaving).toBe(true);
    });
    answer?.();
    await act(() => sending);

    expect(result.current.isSaving).toBe(false);
    expect(result.current.isSaved).toBe(true);
  });

  it('tells a server that does not answer, then forgets it on the next sending', async () => {
    server.use(http.patch(apiUrl('/accounts/{account_id}'), () => HttpResponse.error()));
    const { result } = renderSettingsForm();

    await act(() => result.current.submit());

    expect(result.current.formError).toBe(UNREACHABLE);
    expect(result.current.isSaved).toBe(false);

    server.resetHandlers();
    await act(() => result.current.submit());

    expect(result.current.formError).toBeUndefined();
    expect(result.current.isSaved).toBe(true);
  });

  it('leaves the settings that the demo refuses to change, without an error in the form', async () => {
    const { result, queryClient, onLocked } = renderSettingsForm();
    await openDemoAdminTestSession();

    act(() => {
      result.current.form.setValue('name', 'Lumen Boutique');
    });
    await act(() => result.current.submit());

    expect(onLocked).toHaveBeenCalledOnce();
    expect(result.current.isSaved).toBe(false);
    expect(result.current.formError).toBeUndefined();
    expect(result.current.form.formState.errors).toEqual({});
    const list = queryClient.getQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY);
    expect(list?.items).toEqual(MOCK_ACCOUNTS);
  });
});
