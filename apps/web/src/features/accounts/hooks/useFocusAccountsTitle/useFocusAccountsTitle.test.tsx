import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AccountsTitleFocusContext } from '../../AccountsPage/context';
import { useFocusAccountsTitle } from './useFocusAccountsTitle';

describe('useFocusAccountsTitle', () => {
  it('gives the request of the accounts page', () => {
    const focusTitle = vi.fn();

    /**
     * Gives the request of the page to the hook.
     *
     * @returns The children inside the context.
     */
    function Wrapper({ children }: { children?: ReactNode }) {
      return <AccountsTitleFocusContext value={focusTitle}>{children}</AccountsTitleFocusContext>;
    }

    const { result } = renderHook(() => useFocusAccountsTitle(), { wrapper: Wrapper });
    result.current();

    expect(focusTitle).toHaveBeenCalledOnce();
  });

  it('does nothing outside the accounts page', () => {
    const { result } = renderHook(() => useFocusAccountsTitle());

    expect(() => {
      result.current();
    }).not.toThrow();
  });
});
