import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { useLoginForm } from './useLoginForm';

/**
 * Fills the form of the hook and sends it.
 *
 * @param params The hook result and the values to type.
 */
async function send({
  result,
  email,
  password,
}: {
  result: { current: ReturnType<typeof useLoginForm> };
  email: string;
  password: string;
}) {
  act(() => {
    result.current.form.setValue('email', email);
    result.current.form.setValue('password', password);
  });
  await act(() => result.current.submit());
}

describe('useLoginForm', () => {
  it('starts empty, with "Rester connecté" ticked', () => {
    const { result } = renderHook(() => useLoginForm());

    expect(result.current.form.getValues()).toEqual({ email: '', password: '', remember: true });
    expect(result.current.formError).toBeUndefined();
  });

  it('opens with the values it is given, over the empty ones', () => {
    const { result } = renderHook(() =>
      useLoginForm({ defaultValues: { email: 'camille@maisonlumen.fr', remember: false } }),
    );

    expect(result.current.form.getValues()).toEqual({
      email: 'camille@maisonlumen.fr',
      password: '',
      remember: false,
    });
  });

  it('opens empty when its values are left undefined', () => {
    const { result } = renderHook(() => useLoginForm({ defaultValues: undefined }));

    expect(result.current.form.getValues()).toEqual({ email: '', password: '', remember: true });
  });

  it.each([true, false])(
    'keeps the choice to stay signed in (%j) in the session',
    async (remember) => {
      const { result } = renderHook(() => useLoginForm({ defaultValues: { remember } }));

      await send({ result, email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

      expect(sessionStore.getState().session?.remember).toBe(remember);
    },
  );

  it('opens the session, then calls onSignedIn', async () => {
    const onSignedIn = vi.fn(() => {
      expect(sessionStore.getState().session?.user.email).toBe('camille@maisonlumen.fr');
    });
    const { result } = renderHook(() => useLoginForm({ onSignedIn }));

    await send({ result, email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    expect(onSignedIn).toHaveBeenCalledOnce();
  });

  it('signs in without onSignedIn', async () => {
    const { result } = renderHook(() => useLoginForm());

    await send({ result, email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('keeps the error of a wrong password, without signing in', async () => {
    const onSignedIn = vi.fn();
    const { result } = renderHook(() => useLoginForm({ onSignedIn }));

    await send({ result, email: 'camille@maisonlumen.fr', password: 'lanterne2026' });

    expect(result.current.formError).toBe('Adresse e-mail ou mot de passe incorrect.');
    expect(onSignedIn).not.toHaveBeenCalled();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('sends nothing while a field breaks a rule', async () => {
    let requests = 0;
    server.use(
      http.post(apiUrl('/auth/login'), () => {
        requests += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const { result } = renderHook(() => useLoginForm());

    await send({ result, email: 'camille@', password: '' });

    expect(requests).toBe(0);
    expect(result.current.form.getFieldState('email').error?.message).toBe(
      'Saisissez une adresse e-mail complète.',
    );
  });
});
