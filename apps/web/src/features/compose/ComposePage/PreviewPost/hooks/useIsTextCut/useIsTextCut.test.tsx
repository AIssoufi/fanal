import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsTextCut } from './useIsTextCut';

/** Sizes of an element, as the layout would measure them. */
interface Sizes {
  /** Height of the content. */
  scrollHeight: number;
  /** Height of the element. */
  clientHeight: number;
}

/**
 * Creates an element with the sizes of a layout, which jsdom does not compute.
 *
 * @param sizes Heights of the content and of the element.
 * @returns The element, whose sizes the test may change.
 */
function createElement(sizes: Sizes): HTMLElement {
  const element = document.createElement('p');
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    get: () => sizes.scrollHeight,
  });
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => sizes.clientHeight,
  });
  return element;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useIsTextCut', () => {
  it('tells a content taller than its element', () => {
    const element = createElement({ scrollHeight: 120, clientHeight: 72 });

    const { result } = renderHook(() => useIsTextCut({ elementRef: { current: element } }));

    expect(result.current).toBe(true);
  });

  it('tells a content that fits, up to the exact height of its element', () => {
    const element = createElement({ scrollHeight: 72, clientHeight: 72 });

    const { result } = renderHook(() => useIsTextCut({ elementRef: { current: element } }));

    expect(result.current).toBe(false);
  });

  it('tells nothing cut before the element is on the page', () => {
    const { result } = renderHook(() => useIsTextCut({ elementRef: { current: null } }));

    expect(result.current).toBe(false);
  });

  it('measures again when the watched value changes', () => {
    const sizes = { scrollHeight: 48, clientHeight: 72 };
    const element = createElement(sizes);
    const { result, rerender } = renderHook(
      ({ watch }: { watch: string }) => useIsTextCut({ elementRef: { current: element }, watch }),
      { initialProps: { watch: 'court' } },
    );
    expect(result.current).toBe(false);

    sizes.scrollHeight = 144;
    rerender({ watch: 'un texte bien plus long' });

    expect(result.current).toBe(true);
  });

  it('measures again when the element changes size, and stops once gone', () => {
    let notify: () => void = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const sizes = { scrollHeight: 48, clientHeight: 72 };
    const element = createElement(sizes);
    const elementRef = { current: element };
    const { result, unmount } = renderHook(() => useIsTextCut({ elementRef }));

    sizes.clientHeight = 24;
    act(() => {
      notify();
    });

    expect(result.current).toBe(true);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
