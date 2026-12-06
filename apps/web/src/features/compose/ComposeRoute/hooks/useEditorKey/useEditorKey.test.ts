import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useEditorKey, type UseEditorKeyParams } from './useEditorKey';

/**
 * Renders the hook on the post of an address.
 *
 * @param initialProps The post of the first address.
 * @returns The result of the hook, and how to change the address.
 */
function renderEditorKey(initialProps: UseEditorKeyParams) {
  return renderHook((props: UseEditorKeyParams) => useEditorKey(props), { initialProps });
}

describe('useEditorKey', () => {
  it('keeps its key while the address stays on the same post', () => {
    const { result, rerender } = renderEditorKey({ postId: 'post-1' });
    const key = result.current;

    rerender({ postId: 'post-1' });

    expect(result.current).toBe(key);
  });

  it('keeps its key when a new post takes the address of its draft', () => {
    const { result, rerender } = renderEditorKey({});
    const key = result.current;

    rerender({ postId: 'post-1' });

    expect(result.current).toBe(key);
  });

  it('changes its key when a saved post gives way to a new one', () => {
    const { result, rerender } = renderEditorKey({ postId: 'post-1' });
    const key = result.current;

    rerender({});

    expect(result.current).not.toBe(key);
  });

  it('changes its key when another saved post opens', () => {
    const { result, rerender } = renderEditorKey({ postId: 'post-1' });
    const key = result.current;

    rerender({ postId: 'post-2' });

    expect(result.current).not.toBe(key);
  });

  it('gives each new post its own key, which its saved draft keeps', () => {
    const { result, rerender } = renderEditorKey({});
    const firstKey = result.current;
    rerender({ postId: 'post-1' });

    rerender({});
    const secondKey = result.current;
    rerender({ postId: 'post-2' });

    expect(secondKey).not.toBe(firstKey);
    expect(result.current).toBe(secondKey);
  });

  it('treats an empty id as a post of its own, unlike a new post', () => {
    const { result, rerender } = renderEditorKey({ postId: '' });
    const key = result.current;

    rerender({});

    expect(result.current).not.toBe(key);
  });

  it('starts without parameters on a new post', () => {
    const { result } = renderHook(() => useEditorKey());

    expect(result.current).toBe(0);
  });
});
