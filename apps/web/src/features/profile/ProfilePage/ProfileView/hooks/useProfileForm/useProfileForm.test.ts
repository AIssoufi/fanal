import type { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../../../api/session/store';
import type { ProfileResponse } from '../../../../../../api/types';
import { mockAuthState } from '../../../../../../mocks/auth/state';
import { toMockAccount } from '../../../../../../mocks/auth/utils';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { signInWithMocks } from '../../../../../../test/session';
import { useProfileForm } from './useProfileForm';

/** Profile of the demo account, as the API answers it. */
const PROFILE: ProfileResponse = {
  id: '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7',
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  time_zone: 'Europe/Paris',
  password_changed_at: '2026-09-03T07:30:00Z',
  has_password: true,
  session_started_at: '2026-12-01T08:15:00Z',
  is_demo: false,
};

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/**
 * Renders the hook for the signed-in demo account, inside a data layer.
 *
 * @param queryClient Client of the data layer, which the test reads.
 * @returns The result of `renderHook`.
 */
async function renderProfileForm(queryClient: QueryClient = createTestQueryClient()) {
  await signInWithMocks();
  return renderHook(() => useProfileForm({ profile: PROFILE }), {
    wrapper: createQueryWrapper(queryClient),
  });
}

describe('useProfileForm', () => {
  it('fills the card from the profile, not saved yet', async () => {
    const { result } = await renderProfileForm();

    expect(result.current.form.getValues()).toEqual({
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      timeZone: 'Europe/Paris',
    });
    expect(result.current.isSaved).toBe(false);
    expect(result.current.formError).toBeUndefined();
  });

  it('starts empty, in the time zone of Paris, without a profile', () => {
    const { result } = renderHook(() => useProfileForm(), { wrapper: createQueryWrapper() });

    expect(result.current.form.getValues()).toEqual({
      name: '',
      email: '',
      timeZone: 'Europe/Paris',
    });
  });

  it('saves the values as the API stored them, in the cache and the session too', async () => {
    const queryClient = createTestQueryClient();
    const { result } = await renderProfileForm(queryClient);

    act(() => {
      result.current.form.setValue('name', '  Camille Roux-Lemaire ');
      result.current.form.setValue('email', 'C@Lumen.fr');
      result.current.form.setValue('timeZone', 'Indian/Comoro');
    });
    await act(() => result.current.submit());

    expect(result.current.form.getValues()).toEqual({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
      timeZone: 'Indian/Comoro',
    });
    expect(result.current.isSaved).toBe(true);
    expect(queryClient.getQueryData(['profile'])).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
      time_zone: 'Indian/Comoro',
    });
    expect(sessionStore.getState().session?.user).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
    });
    expect(mockAuthState.accounts[0]?.timeZone).toBe('Indian/Comoro');
  });

  it('forgets "saved" once the user types again', async () => {
    const { result } = await renderProfileForm();
    await act(() => result.current.submit());

    act(() => {
      result.current.form.setValue('name', 'Camille');
    });

    expect(result.current.isSaved).toBe(false);
  });

  it('checks the values before sending, without calling the API', async () => {
    let calls = 0;
    server.use(
      http.patch(apiUrl('/me'), () => {
        calls += 1;
        return undefined;
      }),
    );
    const { result } = await renderProfileForm();

    act(() => {
      result.current.form.setValue('name', ' ');
      result.current.form.setValue('email', 'camille@lumen');
    });
    await act(() => result.current.submit());

    expect(calls).toBe(0);
    expect(result.current.form.getFieldState('name').error?.message).toBe(
      'Renseignez votre prénom et votre nom.',
    );
    expect(result.current.form.getFieldState('email').error?.message).toBe(
      'Saisissez une adresse e-mail complète.',
    );
    expect(result.current.isSaved).toBe(false);
  });

  it('puts a taken address on its field, and changes nothing', async () => {
    mockAuthState.accounts.push(
      toMockAccount({
        name: 'Inès Morel',
        email: 'ines@atelier-morel.fr',
        password: 'Atelier2026',
        workspace_name: 'Atelier Morel',
      }),
    );
    const { result } = await renderProfileForm();

    act(() => {
      result.current.form.setValue('email', 'ines@atelier-morel.fr');
    });
    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('email').error?.message).toBe(
      'Un autre compte utilise déjà cette adresse. Choisissez-en une autre.',
    );
    expect(result.current.isSaved).toBe(false);
    expect(sessionStore.getState().session?.user.email).toBe('camille@maisonlumen.fr');
  });

  it('tells a lost network under the card, and keeps what was typed', async () => {
    server.use(http.patch(apiUrl('/me'), () => HttpResponse.error()));
    const { result } = await renderProfileForm();

    act(() => {
      result.current.form.setValue('name', 'Camille Roux-Lemaire');
    });
    await act(() => result.current.submit());

    expect(result.current.formError).toBe(UNREACHABLE);
    expect(result.current.form.getValues('name')).toBe('Camille Roux-Lemaire');
  });

  it('forgets the error of the card at the next sending', async () => {
    server.use(http.patch(apiUrl('/me'), () => HttpResponse.error()));
    const { result } = await renderProfileForm();
    await act(() => result.current.submit());

    server.resetHandlers();
    await act(() => result.current.submit());

    expect(result.current.formError).toBeUndefined();
    expect(result.current.isSaved).toBe(true);
  });
});
