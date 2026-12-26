import { renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';

import { deletionResultStore } from '../../../store/deletionResultStore';
import { useDeletionResult } from './useDeletionResult';

describe('useDeletionResult', () => {
  it('tells the deletion for as long as the page stays open, then never again', () => {
    deletionResultStore.getState().announce();

    const { result, rerender, unmount } = renderHook(() => useDeletionResult(), {
      wrapper: StrictMode,
    });
    expect(result.current).toBe(true);
    rerender();
    expect(result.current).toBe(true);
    unmount();

    expect(renderHook(() => useDeletionResult()).result.current).toBe(false);
  });

  it('tells nothing on a page that opens without a deletion', () => {
    expect(renderHook(() => useDeletionResult()).result.current).toBe(false);
  });
});
