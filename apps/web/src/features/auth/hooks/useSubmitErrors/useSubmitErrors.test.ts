import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSubmitErrors } from './useSubmitErrors';

/** Values of the form of the tests. */
interface Values {
  /** Address. */
  email: string;
  /** Password. */
  password: string;
}

describe('useSubmitErrors', () => {
  it('starts without an error of the form', () => {
    const { result } = renderHook(() => useSubmitErrors<Values>({ setError: vi.fn() }));

    expect(result.current.formError).toBeUndefined();
  });

  it('marks each field, focusing the first, and shows the error of the form', () => {
    const setError = vi.fn();
    const { result } = renderHook(() => useSubmitErrors<Values>({ setError }));

    act(() => {
      result.current.showErrors([
        { field: 'password', message: 'Trop long.' },
        { message: 'Le serveur ne répond pas.' },
        { field: 'email', message: 'Adresse prise.' },
      ]);
    });

    expect(setError.mock.calls).toEqual([
      ['password', { type: 'server', message: 'Trop long.' }, { shouldFocus: true }],
      ['email', { type: 'server', message: 'Adresse prise.' }, { shouldFocus: false }],
    ]);
    expect(result.current.formError).toBe('Le serveur ne répond pas.');
  });

  it('shows no error of the form when every error has its field', () => {
    const { result } = renderHook(() => useSubmitErrors<Values>({ setError: vi.fn() }));

    act(() => {
      result.current.showErrors([{ message: 'Avant.' }]);
    });
    act(() => {
      result.current.showErrors([{ field: 'email', message: 'Adresse prise.' }]);
    });

    expect(result.current.formError).toBeUndefined();
  });

  it('clears the error of the form', () => {
    const { result } = renderHook(() => useSubmitErrors<Values>({ setError: vi.fn() }));
    act(() => {
      result.current.showErrors([{ message: 'Erreur.' }]);
    });

    act(() => {
      result.current.clearFormError();
    });

    expect(result.current.formError).toBeUndefined();
  });

  it('does nothing for an empty list', () => {
    const setError = vi.fn();
    const { result } = renderHook(() => useSubmitErrors<Values>({ setError }));

    act(() => {
      result.current.showErrors([]);
    });

    expect(setError).not.toHaveBeenCalled();
    expect(result.current.formError).toBeUndefined();
  });
});
