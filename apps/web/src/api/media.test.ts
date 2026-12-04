import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from '../mocks/media/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { ApiError } from './ApiError';
import { describeMedia, listMedia, mediaQueryOptions } from './media';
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
