import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PHONE_MEDIA, TABLET_ONLY_MEDIA } from '../../styles/media';
import { type MatchMediaMock, mockMatchMedia } from '../../test/media';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  let media: MatchMediaMock | undefined;

  afterEach(() => {
    media?.restore();
    media = undefined;
  });

  it('tells whether the query matches, and follows the window', () => {
    media = mockMatchMedia([TABLET_ONLY_MEDIA]);
    const { result } = renderHook(() => useMediaQuery(TABLET_ONLY_MEDIA));

    expect(result.current).toBe(true);

    act(() => {
      media?.setMatching([PHONE_MEDIA]);
    });
    expect(result.current).toBe(false);

    act(() => {
      media?.setMatching([TABLET_ONLY_MEDIA, PHONE_MEDIA]);
    });
    expect(result.current).toBe(true);
  });

  it('follows a new query, and stops listening once unmounted', () => {
    media = mockMatchMedia([PHONE_MEDIA]);
    const { result, rerender, unmount } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: TABLET_ONLY_MEDIA },
    });

    expect(result.current).toBe(false);
    expect(media.countListeners(TABLET_ONLY_MEDIA)).toBe(1);

    rerender({ query: PHONE_MEDIA });
    expect(result.current).toBe(true);
    expect(media.countListeners(TABLET_ONLY_MEDIA)).toBe(0);
    expect(media.countListeners(PHONE_MEDIA)).toBe(1);

    unmount();
    expect(media.countListeners(PHONE_MEDIA)).toBe(0);
  });

  it('gives false without matchMedia, as in jsdom', () => {
    const { result, unmount } = renderHook(() => useMediaQuery(TABLET_ONLY_MEDIA));

    expect(result.current).toBe(false);
    expect(() => {
      unmount();
    }).not.toThrow();
  });

  it.each([[undefined], ['matchMedia'], [{}]])(
    'gives false when matchMedia is %j, not a function',
    (value) => {
      const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
      Object.defineProperty(window, 'matchMedia', { configurable: true, value });
      try {
        const { result } = renderHook(() => useMediaQuery(TABLET_ONLY_MEDIA));

        expect(result.current).toBe(false);
      } finally {
        Reflect.deleteProperty(window, 'matchMedia');
        if (original) {
          Object.defineProperty(window, 'matchMedia', original);
        }
      }
    },
  );

  it.each([[''], ['   ']])('gives false for the empty query %j, without reading it', (query) => {
    media = mockMatchMedia([query]);
    const { result } = renderHook(() => useMediaQuery(query));

    expect(result.current).toBe(false);
    expect(media.countListeners(query)).toBe(0);
  });
});
