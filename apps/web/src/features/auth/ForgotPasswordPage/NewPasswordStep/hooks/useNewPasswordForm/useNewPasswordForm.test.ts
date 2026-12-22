import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { requestPasswordReset } from '../../../../../../api/auth';
import { sessionStore } from '../../../../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../../../../mocks/auth/constants';
import { mockAuthState } from '../../../../../../mocks/auth/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { openTestSession } from '../../../../../../test/session';
import { useNewPasswordForm } from './useNewPasswordForm';

/** Message of a link that no longer works. */
const INVALID_LINK =
  'Ce lien n’est plus valable\u00a0: il a expiré ou a déjà servi. Demandez-en un nouveau.';

/** Result of the hook, as `renderHook` gives it. */
interface HookResult {
  /** What the hook returned at its last render. */
  current: ReturnType<typeof useNewPasswordForm>;
}

/**
 * Types the new password and its confirmation in the form of the hook.
 *
 * @param params The hook result and the two values.
 */
function type({
  result,
  password,
  confirmation,
}: {
  result: HookResult;
  password: string;
  confirmation: string;
}) {
  act(() => {
    result.current.form.setValue('password', password);
    result.current.form.setValue('confirmation', confirmation);
  });
}

/**
 * Types a valid new password in the form of the hook and sends it.
 *
 * @param result The hook result.
 */
async function save(result: HookResult) {
  type({ result, password: 'Phare2027', confirmation: 'Phare2027' });
  await act(() => result.current.submit());
}

describe('useNewPasswordForm', () => {
  it('starts empty, with nothing to save', () => {
    const { result } = renderHook(() => useNewPasswordForm({ token: 'mock-reset-1' }));

    expect(result.current.form.getValues()).toEqual({ password: '', confirmation: '' });
    expect(result.current).toMatchObject({
      ruleState: 'empty',
      isMismatch: false,
      canSave: false,
      formError: undefined,
    });
  });

  it.each([
    ['Phare2027', 'met'],
    ['phare2027', 'unmet'],
    ['Phare', 'unmet'],
  ])('colors the rules of "%s" as %s', (password, ruleState) => {
    const { result } = renderHook(() => useNewPasswordForm());

    type({ result, password, confirmation: '' });

    expect(result.current.ruleState).toBe(ruleState);
  });

  it('tells a confirmation that differs, and waits for it to match', () => {
    const { result } = renderHook(() => useNewPasswordForm());

    type({ result, password: 'Phare2027', confirmation: 'Phare' });
    expect(result.current).toMatchObject({ isMismatch: true, canSave: false });

    type({ result, password: 'Phare2027', confirmation: 'Phare2027' });
    expect(result.current).toMatchObject({ isMismatch: false, canSave: true });
  });

  it('waits for the rules even when the confirmation matches', () => {
    const { result } = renderHook(() => useNewPasswordForm());

    type({ result, password: 'phare2027', confirmation: 'phare2027' });

    expect(result.current).toMatchObject({ isMismatch: false, canSave: false });
  });

  it('saves the password, forgets the session of the tab, then calls onReset', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    openTestSession();
    const onReset = vi.fn(() => {
      expect(sessionStore.getState().session).toBeNull();
    });
    const { result } = renderHook(() => useNewPasswordForm({ token: 'mock-reset-1', onReset }));

    await save(result);

    expect(onReset).toHaveBeenCalledOnce();
    expect(mockAuthState.accounts[0]?.password).toBe('Phare2027');
  });

  it('sends nothing while the confirmation differs', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    const onReset = vi.fn();
    const { result } = renderHook(() => useNewPasswordForm({ token: 'mock-reset-1', onReset }));

    type({ result, password: 'Phare2027', confirmation: 'Phare2028' });
    await act(() => result.current.submit());

    expect(onReset).not.toHaveBeenCalled();
    expect(mockAuthState.accounts[0]?.password).toBe(DEMO_ACCOUNT.password);
  });

  it('calls onInvalidLink for a link that no longer works', async () => {
    const onReset = vi.fn();
    const onInvalidLink = vi.fn();
    const { result } = renderHook(() =>
      useNewPasswordForm({ token: 'mock-reset-9', onReset, onInvalidLink }),
    );

    await save(result);

    expect(onInvalidLink).toHaveBeenCalledOnce();
    expect(onReset).not.toHaveBeenCalled();
    expect(result.current.formError).toBeUndefined();
  });

  it('tells a link that no longer works under the button without onInvalidLink', async () => {
    const { result } = renderHook(() => useNewPasswordForm({ token: 'mock-reset-9' }));

    await save(result);

    expect(result.current.formError).toBe(INVALID_LINK);
  });

  it('sends an empty token without one, which the API refuses as a link', async () => {
    const onInvalidLink = vi.fn();
    const { result } = renderHook(() => useNewPasswordForm({ onInvalidLink }));

    await save(result);

    expect(onInvalidLink).toHaveBeenCalledOnce();
  });

  it('keeps the session of the tab when the password is not saved', async () => {
    openTestSession();
    const { result } = renderHook(() => useNewPasswordForm({ token: 'mock-reset-9' }));

    await save(result);

    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('tells the server does not answer under the button', async () => {
    server.use(http.post(apiUrl('/auth/password-reset/confirm'), () => HttpResponse.error()));
    const onInvalidLink = vi.fn();
    const { result } = renderHook(() =>
      useNewPasswordForm({ token: 'mock-reset-1', onInvalidLink }),
    );

    await save(result);

    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(onInvalidLink).not.toHaveBeenCalled();
  });
});
