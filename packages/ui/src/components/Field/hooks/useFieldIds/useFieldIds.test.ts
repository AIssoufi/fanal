import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFieldIds } from './useFieldIds';

describe('useFieldIds', () => {
  it('keeps the id the caller chose and derives the hint id from it', () => {
    const { result } = renderHook(() => useFieldIds('publish-date'));

    expect(result.current).toEqual({ controlId: 'publish-date', hintId: 'publish-date-hint' });
  });

  it.each([undefined, '', '   '])('generates a unique id when the id is %j', (id) => {
    const first = renderHook(() => useFieldIds(id)).result.current;
    const second = renderHook(() => useFieldIds(id)).result.current;

    expect(first.controlId).not.toBe('');
    expect(first.controlId.trim()).toBe(first.controlId);
    expect(first.controlId).not.toBe(second.controlId);
    expect(first.hintId).toBe(`${first.controlId}-hint`);
  });

  it('keeps the same ids across renders', () => {
    const { result, rerender } = renderHook(() => useFieldIds());
    const firstIds = result.current;

    rerender();

    expect(result.current).toEqual(firstIds);
  });
});
