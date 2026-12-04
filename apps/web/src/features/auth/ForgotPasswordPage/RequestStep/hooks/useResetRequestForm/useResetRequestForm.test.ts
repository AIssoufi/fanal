import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { mockAuthState } from '../../../../../../mocks/auth/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { useResetRequestForm } from './useResetRequestForm';

/**
 * Types an address in the form of the hook and sends it.
 *
 * @param params The hook result and the address.
 */
async function send({
  result,
  email,
}: {
  result: { current: ReturnType<typeof useResetRequestForm> };
  email: string;
}) {
  act(() => {
    result.current.form.setValue('email', email);
  });
  await act(() => result.current.submit());
}

describe('useResetRequestForm', () => {
  it('starts empty, without error', () => {
    const { result } = renderHook(() => useResetRequestForm());

    expect(result.current.form.getValues()).toEqual({ email: '' });
    expect(result.current.formError).toBeUndefined();
  });

  it('asks for a link, then calls onSent with the address without its blanks', async () => {
    const onSent = vi.fn();
    const { result } = renderHook(() => useResetRequestForm({ onSent }));

    await send({ result, email: ' camille@maisonlumen.fr ' });

    expect(onSent).toHaveBeenCalledWith('camille@maisonlumen.fr');
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
  });

  it('sends without onSent', async () => {
    const { result } = renderHook(() => useResetRequestForm());

    await send({ result, email: 'camille@maisonlumen.fr' });

    expect(result.current.formError).toBeUndefined();
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
  });

  it('sends nothing for an incomplete address, and tells it on the field', async () => {
    const onSent = vi.fn();
    const { result } = renderHook(() => useResetRequestForm({ onSent }));

    await send({ result, email: 'camille' });

    expect(result.current.form.getFieldState('email').error?.message).toBe(
      'Saisissez une adresse e-mail complète.',
    );
    expect(onSent).not.toHaveBeenCalled();
  });

  it('puts the address that the API refuses on the field', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'email', code: 'string_too_long' }],
          },
          { status: 422 },
        ),
      ),
    );
    const onSent = vi.fn();
    const { result } = renderHook(() => useResetRequestForm({ onSent }));

    await send({ result, email: 'camille@maisonlumen.fr' });

    expect(result.current.form.getFieldState('email').error).toMatchObject({
      type: 'server',
      message: 'Saisissez une adresse e-mail de 320 caractères au plus.',
    });
    expect(onSent).not.toHaveBeenCalled();
  });

  it('tells a 429 without a wait under the button', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () =>
        HttpResponse.json({ status: 429 }, { status: 429 }),
      ),
    );
    const { result } = renderHook(() => useResetRequestForm());

    await send({ result, email: 'camille@maisonlumen.fr' });

    expect(result.current.formError).toBe('Trop de tentatives. Réessayez dans quelques minutes.');
  });

  it('forgets the error of the form when it is sent again', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () => HttpResponse.error(), { once: true }),
    );
    const { result } = renderHook(() => useResetRequestForm());
    await send({ result, email: 'camille@maisonlumen.fr' });
    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );

    await act(() => result.current.submit());

    expect(result.current.formError).toBeUndefined();
  });
});
