import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { showPage } from '../../test/pageShow';
import { usePageRestored } from './usePageRestored';

describe('usePageRestored', () => {
  it('calls the function each time the page comes back from the cache of the browser', () => {
    const onRestored = vi.fn();
    renderHook(() => {
      usePageRestored(onRestored);
    });
    expect(onRestored).not.toHaveBeenCalled();

    showPage({ persisted: true });
    showPage({ persisted: true });

    expect(onRestored).toHaveBeenCalledTimes(2);
  });

  it('calls nothing when the page has just loaded', () => {
    const onRestored = vi.fn();
    renderHook(() => {
      usePageRestored(onRestored);
    });

    showPage({ persisted: false });

    expect(onRestored).not.toHaveBeenCalled();
  });

  it('calls the last function given only, and none once the component is gone', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ onRestored }: { onRestored: () => void }) => {
        usePageRestored(onRestored);
      },
      { initialProps: { onRestored: first } },
    );
    rerender({ onRestored: second });

    showPage({ persisted: true });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    unmount();
    showPage({ persisted: true });
    expect(second).toHaveBeenCalledTimes(1);
  });
});
