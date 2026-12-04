import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from '../mocks/media/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { ApiError } from './ApiError';
import { API_BASE_URL } from './baseUrl';
import {
  createUpload,
  describeMedia,
  listMedia,
  mediaQueryOptions,
  sendMediaFile,
  uploadMedia,
} from './media';
import { getProblemCode } from './problems';

/** Id of the photo of the oven, without description in the mocks. */
const OVEN_ID = MOCK_MEDIA_SEEDS[1]?.id ?? '';

describe('listMedia', () => {
  it('reads the library of the workspace, the last uploaded first', async () => {
    openTestSession();

    const { items } = await listMedia();

    expect(items).toHaveLength(MOCK_MEDIA_SEEDS.length);
    expect(items[0]).toMatchObject({
      name: 'Suspension Opaline',
      kind: 'image',
      alt_text: MOCK_LAMP_ALT_TEXT,
    });
    expect(items[0]?.url).toMatch(/^data:image\/svg\+xml,/);
  });

  it('throws the server error of the API', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/media'), () => HttpResponse.json({}, { status: 503 })));

    await expect(listMedia()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/media'), () => HttpResponse.error()));

    await expect(listMedia()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('mediaQueryOptions', () => {
  it('caches the library under one key', () => {
    expect(mediaQueryOptions().queryKey).toEqual(['media']);
  });
});

describe('describeMedia', () => {
  it('writes the description of a media, then answers the media', async () => {
    openTestSession();

    const media = await describeMedia({ mediaId: OVEN_ID, altText: ' Le four allumé ' });

    expect(media).toMatchObject({ id: OVEN_ID, alt_text: 'Le four allumé' });
    const { items } = await listMedia();
    expect(items.find(({ id }) => id === OVEN_ID)?.alt_text).toBe('Le four allumé');
  });

  it('clears the description', async () => {
    openTestSession();

    await expect(
      describeMedia({ mediaId: MOCK_MEDIA_SEEDS[0]?.id ?? '', altText: null }),
    ).resolves.toMatchObject({ alt_text: null });
  });

  it('throws the 404 of a media that the workspace does not have', async () => {
    openTestSession();

    const error = await describeMedia({ mediaId: 'inconnu', altText: 'Le four' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(getProblemCode(error as ApiError)).toBe('media-not-found');
  });
});

describe('createUpload', () => {
  it('adds a media to the library and gives where its file goes', async () => {
    openTestSession();

    const { media, upload } = await createUpload({
      file_name: 'Le four.png',
      mime_type: 'image/png',
      size: 2048,
    });

    expect(media).toMatchObject({ name: 'Le four', kind: 'image' });
    expect(upload).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'image/png' } });
  });

  it('throws the 422 of a file that the API refuses', async () => {
    openTestSession();

    await expect(
      createUpload({ file_name: 'a.png', mime_type: 'image/png', size: 0 }),
    ).rejects.toMatchObject({ status: 422 });
  });
});

describe('sendMediaFile', () => {
  /** Address of the storage of the tests. */
  const STORAGE_URL = 'https://storage.example.test/lumen/four.png?signature=test';

  /** Where the tests send the file. */
  const UPLOAD = {
    url: STORAGE_URL,
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    expires_at: '2026-12-04T09:15:00Z',
  };

  it('sends the file with the method and the headers of the signature, without token', async () => {
    openTestSession();
    let received: Request | undefined;
    server.use(
      http.put(STORAGE_URL, ({ request }) => {
        received = request;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await sendMediaFile({ upload: UPLOAD, file: new Blob(['png']) });

    expect(received?.headers.get('Content-Type')).toBe('image/png');
    expect(received?.headers.get('Authorization')).toBeNull();
    expect(await received?.text()).toBe('png');
  });

  it.each([[400], [403], [500]])('throws the status %i of a refused file', async (status) => {
    server.use(http.put(STORAGE_URL, () => new HttpResponse(null, { status })));

    await expect(sendMediaFile({ upload: UPLOAD, file: new Blob(['png']) })).rejects.toMatchObject({
      status,
    });
  });

  it('throws a TypeError when the storage cannot be reached', async () => {
    server.use(http.put(STORAGE_URL, () => HttpResponse.error()));

    await expect(sendMediaFile({ upload: UPLOAD, file: new Blob(['png']) })).rejects.toBeInstanceOf(
      TypeError,
    );
  });
});

describe('uploadMedia', () => {
  it('asks the address, then sends the file there', async () => {
    openTestSession();

    const media = await uploadMedia(new File(['mp4'], 'Soufflage.mp4', { type: 'video/mp4' }));

    expect(media).toMatchObject({ name: 'Soufflage', kind: 'video', size: 3 });
  });

  it('throws when the storage refuses the file', async () => {
    openTestSession();
    server.use(
      http.put(`${API_BASE_URL}/media/files/*`, () => new HttpResponse(null, { status: 403 })),
    );

    await expect(
      uploadMedia(new File(['png'], 'four.png', { type: 'image/png' })),
    ).rejects.toMatchObject({ status: 403 });
  });
});
