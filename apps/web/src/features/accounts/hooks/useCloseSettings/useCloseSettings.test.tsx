import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useCloseSettings } from './useCloseSettings';

/** Navigation of the router, as the hook calls it. */
const navigate = vi.fn<(options: unknown) => Promise<void>>(() => Promise.resolve());

// Each render gets a new function, so that the effect of the hook runs again on each render.
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => (options: unknown) => navigate(options),
}));

describe('useCloseSettings', () => {
  it('stays open, and leaves nothing, until it closes', () => {
    navigate.mockClear();
    const { result } = renderHook(() => useCloseSettings());

    expect(result.current.isClosing).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('closes, then goes back to the accounts once', () => {
    navigate.mockClear();
    const { result, rerender } = renderHook(() => useCloseSettings());

    act(() => {
      result.current.close();
    });
    act(() => {
      result.current.close();
    });
    rerender();
    rerender();

    expect(result.current.isClosing).toBe(true);
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: '/comptes', search: {} });
  });
});
