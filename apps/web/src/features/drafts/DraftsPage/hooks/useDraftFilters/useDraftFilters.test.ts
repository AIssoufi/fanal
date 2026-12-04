import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SEARCH_DELAY_MS } from '../../constants';
import { useDraftFilters } from './useDraftFilters';

describe('useDraftFilters', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with an empty search and the most recent changes first', () => {
    const { result } = renderHook(() => useDraftFilters());

    expect(result.current).toMatchObject({ search: '', query: '', sort: 'updated' });
  });

  it('searches the typed text once the typing pauses', () => {
    const { result } = renderHook(() => useDraftFilters());

    act(() => {
      result.current.setSearch('verre');
    });
    expect(result.current.search).toBe('verre');
    expect(result.current.query).toBe('');

    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS - 1);
    });
    expect(result.current.query).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.query).toBe('verre');
  });

  it('waits again after each key', () => {
    const { result } = renderHook(() => useDraftFilters());

    act(() => {
      result.current.setSearch('ve');
    });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS - 1);
    });
    act(() => {
      result.current.setSearch('verre');
    });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS - 1);
    });
    expect(result.current.query).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.query).toBe('verre');
  });

  it.each(['', '   '])('shows every draft at once when the field is emptied to %j', (search) => {
    const { result } = renderHook(() => useDraftFilters());
    act(() => {
      result.current.setSearch('verre');
    });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS);
    });
    expect(result.current.query).toBe('verre');

    act(() => {
      result.current.setSearch(search);
    });
    act(() => {
      vi.advanceTimersByTime(0);
    });

    expect(result.current.query).toBe(search);
  });

  it('changes the order at once', () => {
    const { result } = renderHook(() => useDraftFilters());

    act(() => {
      result.current.setSort('scheduled');
    });

    expect(result.current.sort).toBe('scheduled');
  });

  it('leaves no timer behind once unmounted', () => {
    const { result, unmount } = renderHook(() => useDraftFilters());
    act(() => {
      result.current.setSearch('verre');
    });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
