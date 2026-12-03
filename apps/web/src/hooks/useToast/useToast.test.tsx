import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { ToastProvider } from '../../components/ToastProvider/ToastProvider';
import { useToast } from './useToast';

describe('useToast', () => {
  it('gives the toasts of the provider', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ToastProvider>{children}</ToastProvider>
    );
    const { result } = renderHook(() => useToast(), { wrapper });

    expect(result.current.showToast({ message: 'Brouillon enregistré' })).toBe('toast-1');
  });

  it('does nothing, without throwing, outside the provider', () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.showToast({ message: 'Brouillon enregistré' })).toBe('');
    expect(() => {
      result.current.dismissToast('toast-1');
    }).not.toThrow();
  });
});
