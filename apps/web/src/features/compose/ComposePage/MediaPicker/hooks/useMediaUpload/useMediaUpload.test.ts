import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { API_BASE_URL } from '../../../../../../api/baseUrl';
import { mediaQueryOptions } from '../../../../../../api/media';
import { server } from '../../../../../../mocks/server';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { useMediaUpload, type UseMediaUploadParams } from './useMediaUpload';

/**
 * Gives a file of the computer.
 *
 * @param name Name of the file.
 * @param type Type of the file.
 * @returns The file, of three bytes.
 */
function file(name: string, type = 'image/png'): File {
  return new File(['abc'], name, { type });
}

/**
 * Signs in, then renders the hook with an empty library in the cache.
 *
 * @param params Params of the hook.
 * @returns The result of the render and the query client.
 */
function renderUpload(params: Partial<UseMediaUploadParams> = {}) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(mediaQueryOptions().queryKey, { items: [] });
  const view = renderHook((props: UseMediaUploadParams) => useMediaUpload(props), {
    initialProps: { open: true, ...params },
    wrapper: createQueryWrapper(queryClient),
  });
  return { ...view, queryClient };
}

describe('useMediaUpload', () => {
  it('uploads each file, puts the media first in the library and gives them', async () => {
    const onUploaded = vi.fn();
    const { result, queryClient } = renderUpload({ onUploaded });

    let hasJoined = false;
    await act(async () => {
      hasJoined = await result.current.upload([
        file('Le four.png'),
        file('Soufflage.mp4', 'video/mp4'),
      ]);
    });

    expect(hasJoined).toBe(true);
    expect(onUploaded).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ name: 'Le four' }),
      expect.objectContaining({ name: 'Soufflage' }),
    ]);
    const cached = queryClient.getQueryData(mediaQueryOptions().queryKey);
    expect(cached?.items.slice(0, 2).map(({ name }) => name)).toEqual(['Soufflage', 'Le four']);
    expect(result.current).toMatchObject({ isUploading: false, errors: [] });
  });

  it('tells each refused file, and still gives the others', async () => {
    const onUploaded = vi.fn();
    const { result } = renderUpload({ onUploaded });

    let hasJoined = true;
    await act(async () => {
      hasJoined = await result.current.upload([
        file('Notes.pdf', 'application/pdf'),
        file('Le four.png'),
        new File([], 'Vide.png', { type: 'image/png' }),
      ]);
    });

    expect(hasJoined).toBe(false);
    expect(result.current.errors).toEqual([
      '«\u00a0Notes.pdf\u00a0» n’est pas une image ou une vidéo acceptée\u00a0: JPEG, PNG, WebP, GIF, MP4 ou MOV.',
      '«\u00a0Vide.png\u00a0» est vide.',
    ]);
    expect(onUploaded).toHaveBeenCalledOnce();
  });

  it('tells a file that the storage refused, and gives nothing', async () => {
    const onUploaded = vi.fn();
    const { result } = renderUpload({ onUploaded });
    server.use(
      http.put(`${API_BASE_URL}/media/files/*`, () => new HttpResponse(null, { status: 403 })),
    );

    await act(async () => {
      await result.current.upload([file('Le four.png')]);
    });

    expect(result.current.errors).toEqual([
      '«\u00a0Le four.png\u00a0» n’a pas pu être envoyé. Réessayez.',
    ]);
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('does nothing without files', async () => {
    const onUploaded = vi.fn();
    const { result } = renderUpload({ onUploaded });

    let hasJoined = true;
    await act(async () => {
      hasJoined = await result.current.upload([]);
    });

    expect(hasJoined).toBe(false);
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('forgets the messages at the next opening', async () => {
    const { result, rerender } = renderUpload();
    await act(async () => {
      await result.current.upload([file('Notes.pdf', 'application/pdf')]);
    });
    expect(result.current.errors).toHaveLength(1);

    rerender({ open: false });
    rerender({ open: true });

    expect(result.current.errors).toEqual([]);
  });
});
