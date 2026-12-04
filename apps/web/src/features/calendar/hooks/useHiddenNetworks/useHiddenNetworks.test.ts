import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useHiddenNetworks } from './useHiddenNetworks';

describe('useHiddenNetworks', () => {
  it('hides no network at first', () => {
    const { result } = renderHook(() => useHiddenNetworks());

    expect(result.current.hidden.size).toBe(0);
  });

  it('hides a network, then shows it again', () => {
    const { result } = renderHook(() => useHiddenNetworks());

    act(() => {
      result.current.toggle('x');
      result.current.toggle('facebook');
    });
    expect([...result.current.hidden]).toEqual(['x', 'facebook']);

    act(() => {
      result.current.toggle('x');
    });
    expect([...result.current.hidden]).toEqual(['facebook']);
  });

  it('keeps the same toggle from one render to the next', () => {
    const { result, rerender } = renderHook(() => useHiddenNetworks());
    const { toggle } = result.current;

    rerender();

    expect(result.current.toggle).toBe(toggle);
  });
});
