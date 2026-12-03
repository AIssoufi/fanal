import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../../api/session/store';
import type { SignupFormValues } from '../../../types';
import { useSignupForm } from './useSignupForm';

/** Sign-up that can be sent. */
const READY: SignupFormValues = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspaceName: 'Atelier Morel',
  terms: true,
};

/**
 * Types values in the form of the hook, as a user would.
 *
 * @param params The hook result and the values to type.
 */
function typeValues({
  result,
  values,
}: {
  result: { current: ReturnType<typeof useSignupForm> };
  values: Partial<SignupFormValues>;
}) {
  act(() => {
    Object.entries(values).forEach(([field, value]) => {
      result.current.form.setValue(field as keyof SignupFormValues, value);
    });
  });
}

describe('useSignupForm', () => {
  it('starts empty, waiting for the names, no rule met', () => {
    const { result } = renderHook(() => useSignupForm());

    expect(result.current.blocker).toBe('Renseignez votre nom et celui de votre marque.');
    expect(result.current.passwordChecks.map((check) => check.isMet)).toEqual([
      false,
      false,
      false,
    ]);
    expect(result.current.formError).toBeUndefined();
  });

  it('follows the values as they are typed', () => {
    const { result } = renderHook(() => useSignupForm());

    typeValues({ result, values: { ...READY, terms: false } });

    expect(result.current.blocker).toBe('Acceptez les conditions pour continuer.');
    expect(result.current.passwordChecks.every((check) => check.isMet)).toBe(true);
  });

  it('creates the account, opens its session, then calls onSignedUp', async () => {
    const onSignedUp = vi.fn(() => {
      expect(sessionStore.getState().session?.user.email).toBe('ines@atelier-morel.fr');
    });
    const { result } = renderHook(() => useSignupForm({ onSignedUp }));
    typeValues({ result, values: READY });

    expect(result.current.blocker).toBeUndefined();
    await act(() => result.current.submit());

    expect(onSignedUp).toHaveBeenCalledOnce();
  });

  it('marks a taken address as an error of the server, without signing up', async () => {
    const onSignedUp = vi.fn();
    const { result } = renderHook(() => useSignupForm({ onSignedUp }));
    typeValues({ result, values: { ...READY, email: 'camille@maisonlumen.fr' } });

    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('email').error).toMatchObject({
      type: 'server',
      message: 'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez-en une autre.',
    });
    expect(onSignedUp).not.toHaveBeenCalled();
    expect(sessionStore.getState().session).toBeNull();
  });
});
