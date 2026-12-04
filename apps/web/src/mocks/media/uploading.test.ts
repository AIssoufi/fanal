import { describe, expect, it } from 'vitest';

import { API_BASE_URL } from '../../api/baseUrl';
import { MOCK_MAX_SIZES, MOCK_MEDIA_NAME_MAX_LENGTH } from './constants';
import type { MockMediaState } from './types';
import { addMockUpload, getMockMediaName, readMockUpload } from './uploading';
import { listMockMedia } from './utils';

/** Time of the requests of the tests: 4 December 2026, 09:00 UTC. */
const NOW = Date.UTC(2026, 11, 4, 9);

/**
 * Gives a state of the mocks without changes.
 *
 * @returns The state.
 */
function emptyState(): MockMediaState {
  return { altTexts: new Map(), uploaded: [] };
}

describe('readMockUpload', () => {
  it('reads a file, its type whatever its case and its blanks', () => {
    expect(readMockUpload({ file_name: 'four.png', mime_type: ' IMAGE/PNG ', size: 2048 })).toEqual(
      {
        request: { fileName: 'four.png', mimeType: 'image/png', size: 2048 },
      },
    );
  });

  it.each([
    ['image', 'image/jpeg', MOCK_MAX_SIZES.image],
    ['video', 'video/quicktime', MOCK_MAX_SIZES.video],
  ])('takes an %s of the largest size', (_kind, mimeType, size) => {
    expect(readMockUpload({ file_name: 'a', mime_type: mimeType, size }).request).toMatchObject({
      size,
    });
  });

  it.each([
    [
      { file_name: 'a.pdf', mime_type: 'application/pdf', size: 10 },
      'mime_type',
      'unsupported_type',
    ],
    [{ file_name: 'a', mime_type: '', size: 10 }, 'mime_type', 'unsupported_type'],
    [{ file_name: 'a', mime_type: 'toString', size: 10 }, 'mime_type', 'unsupported_type'],
    [{ file_name: 'a.png', mime_type: 'image/png', size: 0 }, 'size', 'empty_file'],
    [{ file_name: 'a.png', mime_type: 'image/png', size: -1 }, 'size', 'empty_file'],
    [
      { file_name: 'a.png', mime_type: 'image/png', size: MOCK_MAX_SIZES.image + 1 },
      'size',
      'too_large',
    ],
    [
      { file_name: 'a.mp4', mime_type: 'video/mp4', size: MOCK_MAX_SIZES.video + 1 },
      'size',
      'too_large',
    ],
  ])('refuses %j', (body, field, code) => {
    expect(readMockUpload(body)).toEqual({ issues: [{ field, code }] });
  });

  it.each([
    [undefined],
    [null],
    ['four.png'],
    [[]],
    [{}],
    [{ file_name: 'a.png', mime_type: 'image/png', size: 1.5 }],
    [{ file_name: 3, mime_type: 'image/png', size: 2 }],
  ])('refuses the body %j', (body) => {
    expect(readMockUpload(body).issues).toHaveLength(1);
  });
});

describe('getMockMediaName', () => {
  it.each([
    ['photos/Le four.png', 'Le four'],
    ['C:\\photos\\Le four.jpeg', 'Le four'],
    ['archive.tar.gz', 'archive.tar'],
    ['.png', '.png'],
    ['sans extension', 'sans extension'],
    ['', ''],
  ])('names %j %j', (fileName, name) => {
    expect(getMockMediaName(fileName)).toBe(name);
  });

  it('cuts a long name to the length the API keeps', () => {
    expect(getMockMediaName(`${'a'.repeat(300)}.png`)).toHaveLength(MOCK_MEDIA_NAME_MAX_LENGTH);
  });
});

describe('addMockUpload', () => {
  it('adds the media first in the library and signs where its file goes', () => {
    const state = emptyState();

    const { media, upload } = addMockUpload({
      request: { fileName: 'photos/Le four.png', mimeType: 'image/png', size: 2048 },
      workspaceId: 'lumen',
      state,
      now: NOW,
    });

    expect(media).toMatchObject({
      name: 'Le four',
      kind: 'image',
      mime_type: 'image/png',
      size: 2048,
      alt_text: null,
      created_at: '2026-12-04T09:00:00.000Z',
    });
    expect(upload).toEqual({
      url: `${API_BASE_URL}/media/files/lumen/${media.id}.png?expires=2026-12-04T09%3A15%3A00.000Z&signature=mock-signature`,
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      expires_at: '2026-12-04T09:15:00.000Z',
    });
    expect(listMockMedia(state)[0]).toEqual(media);
  });

  it('gives each upload its own media', () => {
    const state = emptyState();
    const request = { fileName: 'four.mov', mimeType: 'video/quicktime', size: 10 };

    const first = addMockUpload({ request, workspaceId: 'lumen', state, now: NOW });
    const second = addMockUpload({ request, workspaceId: 'lumen', state, now: NOW + 1 });

    expect(first.media.id).not.toBe(second.media.id);
    expect(second.media.kind).toBe('video');
    expect(second.upload.url).toContain('.mov?');
    expect(state.uploaded).toHaveLength(2);
  });
});
