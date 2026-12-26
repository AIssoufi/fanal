import { renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';

import { type DeletionResult, deletionResultStore } from '../../../store/deletionResultStore';
import { useDeletionResult } from './useDeletionResult';

describe('useDeletionResult', () => {
  it.each<DeletionResult>(['deleted', 'unconfirmed'])(
    'tells the result « %s » for as long as the page stays open, then never again',
    (announced) => {
      deletionResultStore.getState().announce(announced);

      const { result, rerender, unmount } = renderHook(() => useDeletionResult(), {
        wrapper: StrictMode,
      });
      expect(result.current).toBe(announced);
      rerender();
      expect(result.current).toBe(announced);
      unmount();

      expect(renderHook(() => useDeletionResult()).result.current).toBeNull();
    },
  );

  it('tells nothing on a page that opens without a deletion', () => {
    expect(renderHook(() => useDeletionResult()).result.current).toBeNull();
  });
});
