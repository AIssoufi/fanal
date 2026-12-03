import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ExpiredSession } from '../../../../../api/session/types';
import { createQueryWrapper, createTestQueryClient } from '../../../../../test/query';
import { buildSessionResponse } from '../../../../../test/session';
import { useReconnectForm, type UseReconnectFormParams } from './useReconnectForm';

/** User and workspace of the demo session. */
const { user, workspace } = buildSessionResponse();

/** Session of the demo account that expired, after a sign-in that chose to stay. */
const EXPIRED_SESSION: ExpiredSession = { user, workspace, remember: true };

/**
 * Renders the hook inside a data layer of its own.
 *
 * @param initialProps Parameters of the first render.
 * @returns The render result and the query client.
 */
function renderReconnectForm(initialProps: UseReconnectFormParams) {
  const queryClient = createTestQueryClient();
  const view = renderHook((props: UseReconnectFormParams) => useReconnectForm(props), {
    initialProps,
    wrapper: createQueryWrapper(queryClient),
  });
  return { queryClient, ...view };
}

describe('useReconnectForm', () => {
  it('opens on the address and the choice of the expired session, with no password', () => {
    const { result } = renderReconnectForm({ expiredSession: EXPIRED_SESSION });

    expect(result.current.form.getValues()).toEqual({
      email: 'camille@maisonlumen.fr',
      password: '',
      remember: true,
    });
  });

  it.each([undefined, null])('opens empty without an expired session (%j)', (expiredSession) => {
    const { result } = renderReconnectForm({ expiredSession });

    expect(result.current.form.getValues()).toEqual({ email: '', password: '', remember: false });
  });

  it('opens empty when called without parameters', () => {
    const { result } = renderHook(() => useReconnectForm(), { wrapper: createQueryWrapper() });

    expect(result.current.form.getValues()).toEqual({ email: '', password: '', remember: false });
  });

  it('forgets the password and the error once the dialog closes', async () => {
    const { result, rerender } = renderReconnectForm({ expiredSession: EXPIRED_SESSION });
    act(() => {
      result.current.form.setValue('password', 'Lanterne');
    });
    await act(() => result.current.submit());
    expect(result.current.formError).toBe('Adresse e-mail ou mot de passe incorrect.');

    rerender({ expiredSession: null });

    expect(result.current.form.getValues()).toEqual({ email: '', password: '', remember: false });
    expect(result.current.formError).toBeUndefined();
  });

  it('starts again on the session that expires next', () => {
    const { result, rerender } = renderReconnectForm({ expiredSession: EXPIRED_SESSION });
    act(() => {
      result.current.form.setValue('password', 'typed before');
    });

    rerender({
      expiredSession: {
        user: { ...user, email: 'hugo@maisonlumen.fr' },
        workspace,
        remember: false,
      },
    });

    expect(result.current.form.getValues()).toEqual({
      email: 'hugo@maisonlumen.fr',
      password: '',
      remember: false,
    });
  });

  it('runs the reads of the page again once signed in', async () => {
    const { result, queryClient } = renderReconnectForm({ expiredSession: EXPIRED_SESSION });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    act(() => {
      result.current.form.setValue('password', 'Lanterne2026');
    });

    await act(() => result.current.submit());

    expect(invalidateQueries).toHaveBeenCalledOnce();
  });

  it('runs no read again when the password is wrong', async () => {
    const { result, queryClient } = renderReconnectForm({ expiredSession: EXPIRED_SESSION });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    act(() => {
      result.current.form.setValue('password', 'Lanterne');
    });

    await act(() => result.current.submit());

    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});
