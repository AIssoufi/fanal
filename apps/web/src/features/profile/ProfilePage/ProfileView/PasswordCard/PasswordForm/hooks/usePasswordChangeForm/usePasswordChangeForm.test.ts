import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../../../../../api/session/store';
import { mockAuthState } from '../../../../../../../../mocks/auth/state';
import { server } from '../../../../../../../../mocks/server';
import { apiUrl } from '../../../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../../../test/query';
import { openGoogleSignUpTestSession, signInWithMocks } from '../../../../../../../../test/session';
import { usePasswordChangeForm } from './usePasswordChangeForm';

/** Result of the hook, as `renderHook` gives it. */
interface HookResult {
  /** What the hook returned at its last render. */
  current: ReturnType<typeof usePasswordChangeForm>;
}

/** Parameters of {@link type}. */
interface TypeParams {
  /** The hook result. */
  result: HookResult;
  /** Current password to type. */
  currentPassword: string;
  /** New password to type. */
  newPassword: string;
}

/**
 * Types the two passwords in the form of the hook.
 *
 * @param params The hook result and the two passwords.
 */
function type({ result, currentPassword, newPassword }: TypeParams) {
  act(() => {
    result.current.form.setValue('currentPassword', currentPassword);
    result.current.form.setValue('newPassword', newPassword);
  });
}

describe('usePasswordChangeForm', () => {
  it('starts empty, without error', () => {
    const { result } = renderHook(() => usePasswordChangeForm(), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current.form.getValues()).toEqual({ currentPassword: '', newPassword: '' });
    expect(result.current.formError).toBeUndefined();
  });

  it('changes the password, empties the form, reads the profile again, then calls onChanged', async () => {
    await signInWithMocks();
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['profile'], { name: 'Camille Roux' });
    const onChanged = vi.fn();
    const { result } = renderHook(() => usePasswordChangeForm({ onChanged }), {
      wrapper: createQueryWrapper(queryClient),
    });

    type({ result, currentPassword: 'Lanterne2026', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(mockAuthState.accounts[0]?.password).toBe('Phare2027');
    expect(result.current.form.getValues()).toEqual({ currentPassword: '', newPassword: '' });
    expect(queryClient.getQueryState(['profile'])?.isInvalidated).toBe(true);
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('changes the password without onChanged', async () => {
    await signInWithMocks();
    const { result } = renderHook(() => usePasswordChangeForm(), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: 'Lanterne2026', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(mockAuthState.accounts[0]?.password).toBe('Phare2027');
  });

  it('checks the values before sending', async () => {
    await signInWithMocks();
    const onChanged = vi.fn();
    const { result } = renderHook(() => usePasswordChangeForm({ onChanged }), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: '', newPassword: 'phare' });
    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('currentPassword').error?.message).toBe(
      'Saisissez votre mot de passe actuel.',
    );
    expect(result.current.form.getFieldState('newPassword').error?.message).toBe(
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
    );
    expect(onChanged).not.toHaveBeenCalled();
    expect(mockAuthState.accounts[0]?.password).toBe('Lanterne2026');
  });

  it('puts a wrong current password on its field, and keeps the form', async () => {
    await signInWithMocks();
    const onChanged = vi.fn();
    const { result } = renderHook(() => usePasswordChangeForm({ onChanged }), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: 'Lanterne2027', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('currentPassword').error?.message).toBe(
      'Mot de passe actuel incorrect.',
    );
    expect(result.current.form.getValues('newPassword')).toBe('Phare2027');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('tells the wait of a 429 under the buttons', async () => {
    await signInWithMocks();
    server.use(
      http.post(apiUrl('/me/password'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '30' } },
        ),
      ),
    );
    const { result } = renderHook(() => usePasswordChangeForm(), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: 'Lanterne2027', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(result.current.formError).toBe('Trop de tentatives. Réessayez dans 1 minute.');
  });

  it('tells a lost network under the buttons', async () => {
    await signInWithMocks();
    server.use(http.post(apiUrl('/me/password'), () => HttpResponse.error()));
    const { result } = renderHook(() => usePasswordChangeForm(), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: 'Lanterne2026', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('tells the session that the user has a password once changed', async () => {
    await signInWithMocks();
    const { result } = renderHook(() => usePasswordChangeForm(), {
      wrapper: createQueryWrapper(),
    });

    type({ result, currentPassword: 'Lanterne2026', newPassword: 'Phare2027' });
    await act(() => result.current.submit());

    expect(sessionStore.getState().session?.user.has_password).toBe(true);
  });
});

describe('usePasswordChangeForm of an account without a password', () => {
  it('sends the new password alone, then reads the profile again and calls onChanged', async () => {
    const { user: jade } = await openGoogleSignUpTestSession();
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['profile'], { name: 'Jade Morel', has_password: false });
    const onChanged = vi.fn();
    let sentBody: unknown;
    server.use(
      http.post(apiUrl('/me/password'), async ({ request }) => {
        sentBody = await request.clone().json();
        // Returning nothing lets the default mock answer.
        return undefined;
      }),
    );
    const { result } = renderHook(
      () => usePasswordChangeForm({ onChanged, needsCurrentPassword: false }),
      { wrapper: createQueryWrapper(queryClient) },
    );

    act(() => {
      result.current.form.setValue('newPassword', 'Phare2027');
    });
    await act(() => result.current.submit());

    expect(sentBody).toEqual({ new_password: 'Phare2027' });
    expect(mockAuthState.accounts.find(({ id }) => id === jade.id)?.password).toBe('Phare2027');
    expect(queryClient.getQueryState(['profile'])?.isInvalidated).toBe(true);
    expect(sessionStore.getState().session?.user.has_password).toBe(true);
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('checks the new password alone before sending', async () => {
    await openGoogleSignUpTestSession();
    const onChanged = vi.fn();
    const { result } = renderHook(
      () => usePasswordChangeForm({ onChanged, needsCurrentPassword: false }),
      { wrapper: createQueryWrapper() },
    );

    type({ result, currentPassword: '', newPassword: 'phare' });
    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('currentPassword').error).toBeUndefined();
    expect(result.current.form.getFieldState('newPassword').error?.message).toBe(
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
    );
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('reads the profile again, without an error, when a password was chosen meanwhile', async () => {
    await signInWithMocks();
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['profile'], { name: 'Camille Roux', has_password: false });
    const onChanged = vi.fn();
    const { result } = renderHook(
      () => usePasswordChangeForm({ onChanged, needsCurrentPassword: false }),
      { wrapper: createQueryWrapper(queryClient) },
    );

    act(() => {
      result.current.form.setValue('newPassword', 'Phare2027');
    });
    await act(() => result.current.submit());

    expect(queryClient.getQueryState(['profile'])?.isInvalidated).toBe(true);
    expect(result.current.formError).toBeUndefined();
    expect(result.current.form.formState.errors).toEqual({});
    expect(mockAuthState.accounts[0]?.password).toBe('Lanterne2026');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('still tells the other errors of the API under the buttons', async () => {
    await openGoogleSignUpTestSession();
    server.use(http.post(apiUrl('/me/password'), () => HttpResponse.error()));
    const { result } = renderHook(() => usePasswordChangeForm({ needsCurrentPassword: false }), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.form.setValue('newPassword', 'Phare2027');
    });
    await act(() => result.current.submit());

    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });
});
