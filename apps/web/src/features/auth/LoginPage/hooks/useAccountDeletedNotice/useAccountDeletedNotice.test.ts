import { renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';

import { accountDeletedStore } from '../../../store/accountDeletedStore';
import { useAccountDeletedNotice } from './useAccountDeletedNotice';

describe('useAccountDeletedNotice', () => {
  it('tells the deletion for as long as the page stays open, then never again', () => {
    accountDeletedStore.getState().announce();

    const { result, rerender, unmount } = renderHook(() => useAccountDeletedNotice(), {
      wrapper: StrictMode,
    });
    expect(result.current).toBe(true);
    rerender();
    expect(result.current).toBe(true);
    unmount();

    expect(renderHook(() => useAccountDeletedNotice()).result.current).toBe(false);
  });

  it('tells nothing on a page that opens without a deletion', () => {
    expect(renderHook(() => useAccountDeletedNotice()).result.current).toBe(false);
  });
});
