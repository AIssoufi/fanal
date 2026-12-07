import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useSourceText } from './useSourceText';

/**
 * Builds a container holding a pre with a text, as a rendered source block.
 *
 * @param text The text of the pre, or nothing for a block still loading.
 * @returns The container.
 */
function blockOf(text?: string) {
  const container = document.createElement('div');
  if (text !== undefined) {
    const pre = document.createElement('pre');
    pre.textContent = text;
    container.append(pre);
  }
  return container;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useSourceText', () => {
  it('reads the code that the block already shows', () => {
    const ref = { current: blockOf('<Button />') };
    const { result } = renderHook(() => useSourceText(ref));

    expect(result.current).toBe('<Button />');
  });

  it('follows the block from its placeholder to its code, then each change of its text', async () => {
    const container = blockOf();
    const ref = { current: container };
    const { result } = renderHook(() => useSourceText(ref));
    expect(result.current).toBe('');

    const pre = document.createElement('pre');
    pre.append('<Button />');
    await act(async () => {
      container.append(pre);
      await Promise.resolve();
    });
    expect(result.current).toBe('<Button />');

    await act(async () => {
      const [text] = pre.childNodes;
      if (text instanceof Text) {
        text.data = '<Button variant="ghost" />';
      }
      await Promise.resolve();
    });
    expect(result.current).toBe('<Button variant="ghost" />');
  });

  it('reads nothing without an element', () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');

    const ref = { current: null };
    const { result } = renderHook(() => useSourceText(ref));

    expect(result.current).toBe('');
    expect(observe).not.toHaveBeenCalled();
  });

  it('stops following the block once unmounted', () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const ref = { current: blockOf('code') };
    const { unmount } = renderHook(() => useSourceText(ref));
    expect(disconnect).not.toHaveBeenCalled();

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
  });
});
