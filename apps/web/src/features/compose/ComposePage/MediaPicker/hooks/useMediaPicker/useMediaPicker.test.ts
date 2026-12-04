import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { mediaQueryOptions } from '../../../../../../api/media';
import type { MediaResponse } from '../../../../../../api/types';
import { MOCK_MEDIA_SEEDS } from '../../../../../../mocks/media/constants';
import { mockMediaState } from '../../../../../../mocks/media/state';
import { toMockMedia } from '../../../../../../mocks/media/utils';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { useMediaPicker, type UseMediaPickerParams } from './useMediaPicker';

/** Library of the mocks, as the API answers it. */
const LIBRARY: MediaResponse[] = MOCK_MEDIA_SEEDS.map((seed) =>
  toMockMedia({ seed, state: { altTexts: new Map(), uploaded: [] } }),
);

/** The photo of the lamp, described, and the one of the oven, not described. */
const [LAMP, OVEN] = LIBRARY as [MediaResponse, MediaResponse];

/**
 * Signs in, then renders the hook with the library of the mocks in the cache.
 *
 * @param params Params other than the library.
 * @returns The result of the render and the query client.
 */
function renderPicker(params: Partial<UseMediaPickerParams> = {}) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(mediaQueryOptions().queryKey, { items: LIBRARY });
  const view = renderHook((props: UseMediaPickerParams) => useMediaPicker(props), {
    initialProps: { open: true, initialIds: [], library: LIBRARY, ...params },
    wrapper: createQueryWrapper(queryClient),
  });
  return { ...view, queryClient };
}

describe('useMediaPicker', () => {
  it('starts from the media of the post, in their order', () => {
    const { result } = renderPicker({ initialIds: [OVEN.id, LAMP.id] });

    expect(result.current.selectedIds).toEqual([OVEN.id, LAMP.id]);
    expect(result.current).toMatchObject({ isAdding: false, hasFailed: false });
  });

  it('chooses media after the others while room is left', () => {
    const { result } = renderPicker({ initialIds: [OVEN.id] });

    act(() => {
      result.current.choose([LAMP.id, OVEN.id, 'a', 'b', 'c']);
    });

    expect(result.current.selectedIds).toEqual([OVEN.id, LAMP.id, 'a', 'b']);
  });

  it('gives the description typed, or the one of the library', () => {
    const { result } = renderPicker();

    expect(result.current.getAltText(LAMP)).toBe(LAMP.alt_text);
    expect(result.current.getAltText(OVEN)).toBe('');
    act(() => {
      result.current.changeAltText({ mediaId: LAMP.id, altText: '' });
    });
    expect(result.current.getAltText(LAMP)).toBe('');
  });

  it('saves the descriptions, updates the library of the cache, then gives the media', async () => {
    const onAdd = vi.fn();
    const { result, queryClient } = renderPicker({ onAdd });

    act(() => {
      result.current.toggle(OVEN.id);
      result.current.toggle(LAMP.id);
      result.current.changeAltText({ mediaId: OVEN.id, altText: 'Le four allumé' });
    });
    await act(() => result.current.add());

    expect(onAdd).toHaveBeenCalledWith([OVEN.id, LAMP.id]);
    expect(mockMediaState.altTexts.get(OVEN.id)).toBe('Le four allumé');
    expect(mockMediaState.altTexts.has(LAMP.id)).toBe(false);
    const cached = queryClient.getQueryData(mediaQueryOptions().queryKey);
    expect(cached?.items.find(({ id }) => id === OVEN.id)?.alt_text).toBe('Le four allumé');
  });

  it('tells a failed saving, gives nothing, and clears the failure at the next opening', async () => {
    const onAdd = vi.fn();
    const { result, rerender } = renderPicker({ onAdd, initialIds: [OVEN.id] });
    server.use(http.patch(apiUrl('/media/{media_id}'), () => HttpResponse.error()));

    act(() => {
      result.current.changeAltText({ mediaId: OVEN.id, altText: 'Le four' });
    });
    await act(() => result.current.add());

    expect(result.current).toMatchObject({ hasFailed: true, isAdding: false });
    expect(onAdd).not.toHaveBeenCalled();
    rerender({ open: false, initialIds: [OVEN.id], library: LIBRARY });
    rerender({ open: true, initialIds: [], library: LIBRARY });
    expect(result.current).toMatchObject({ hasFailed: false, selectedIds: [] });
    expect(result.current.getAltText(OVEN)).toBe('');
  });

  it('gives the media without a request when no description changed', async () => {
    const onAdd = vi.fn();
    const { result } = renderPicker({ onAdd, initialIds: [LAMP.id, 'gone'] });
    server.use(http.patch(apiUrl('/media/{media_id}'), () => HttpResponse.error()));

    await act(() => result.current.add());

    expect(onAdd).toHaveBeenCalledWith([LAMP.id, 'gone']);
    expect(result.current.hasFailed).toBe(false);
  });
});
