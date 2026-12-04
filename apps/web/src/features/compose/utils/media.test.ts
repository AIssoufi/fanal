import { describe, expect, it } from 'vitest';

import type { MediaResponse } from '../../../api/types';
import { POST_MEDIA_MAX_COUNT } from '../constants/media';
import {
  formatAddLabel,
  formatChosenCount,
  formatMediaMeta,
  getAltTextLabel,
  chooseMediaIds,
  getDraftMedia,
  needsAltText,
  toggleMediaId,
} from './media';

/**
 * Gives a media of the tests.
 *
 * @param changes Values that differ from a photo without description.
 * @returns The media.
 */
function buildMedia(changes: Partial<MediaResponse> = {}): MediaResponse {
  return {
    id: 'lamp',
    name: 'Suspension Opaline',
    kind: 'image',
    mime_type: 'image/jpeg',
    size: 1024,
    alt_text: null,
    url: 'https://example.test/lamp.jpg',
    created_at: '2026-12-02T09:00:00Z',
    ...changes,
  };
}

describe('needsAltText', () => {
  it.each([
    [{ kind: 'image', alt_text: null }, true],
    [{ kind: 'image', alt_text: '' }, true],
    [{ kind: 'image', alt_text: '   ' }, true],
    [{ kind: 'image', alt_text: 'Lampe ambrée' }, false],
    [{ kind: 'video', alt_text: null }, false],
  ] as const)('tells %j', (media, expected) => {
    expect(needsAltText(media)).toBe(expected);
  });
});

describe('getDraftMedia', () => {
  const lamp = buildMedia();
  const oven = buildMedia({ id: 'oven', name: 'Le four' });

  it('gives the media in the order of the post', () => {
    expect(getDraftMedia({ library: [lamp, oven], mediaIds: ['oven', 'lamp'] })).toEqual([
      oven,
      lamp,
    ]);
  });

  it('leaves out the ids that the library does not hold', () => {
    expect(getDraftMedia({ library: [lamp], mediaIds: ['gone', 'lamp'] })).toEqual([lamp]);
    expect(getDraftMedia({ library: [], mediaIds: ['lamp'] })).toEqual([]);
    expect(getDraftMedia({ library: [lamp], mediaIds: [] })).toEqual([]);
  });
});

describe('toggleMediaId', () => {
  it('chooses a media after the others', () => {
    expect(toggleMediaId({ mediaIds: ['a'], mediaId: 'b' })).toEqual(['a', 'b']);
    expect(toggleMediaId({ mediaIds: [], mediaId: 'a' })).toEqual(['a']);
  });

  it('leaves out a chosen media, the others keeping their order', () => {
    expect(toggleMediaId({ mediaIds: ['a', 'b', 'c'], mediaId: 'b' })).toEqual(['a', 'c']);
  });

  it('adds nothing once the most media are chosen, but still leaves one out', () => {
    const full = ['a', 'b', 'c', 'd'];

    expect(full).toHaveLength(POST_MEDIA_MAX_COUNT);
    expect(toggleMediaId({ mediaIds: full, mediaId: 'e' })).toEqual(full);
    expect(toggleMediaId({ mediaIds: full, mediaId: 'a' })).toEqual(['b', 'c', 'd']);
    expect(toggleMediaId({ mediaIds: ['a'], mediaId: 'b', maxCount: 1 })).toEqual(['a']);
    expect(toggleMediaId({ mediaIds: [], mediaId: 'a', maxCount: 0 })).toEqual([]);
  });

  it('gives a new list, even unchanged', () => {
    const mediaIds = ['a', 'b', 'c', 'd'];

    expect(toggleMediaId({ mediaIds, mediaId: 'e' })).not.toBe(mediaIds);
  });
});

describe('chooseMediaIds', () => {
  it('chooses the media after the others, each once', () => {
    expect(chooseMediaIds({ mediaIds: ['a'], added: ['b', 'a', 'c', 'b'] })).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(chooseMediaIds({ mediaIds: [], added: [] })).toEqual([]);
  });

  it('stops once the most media are chosen', () => {
    expect(chooseMediaIds({ mediaIds: ['a', 'b', 'c'], added: ['d', 'e'] })).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    expect(chooseMediaIds({ mediaIds: ['a'], added: ['b'], maxCount: 1 })).toEqual(['a']);
  });
});

describe('formatMediaMeta', () => {
  it('writes the kind and the day of the upload, as the mockup does', () => {
    expect(formatMediaMeta({ media: buildMedia(), timeZone: 'Europe/Paris' })).toBe(
      'Photo · 2 déc.',
    );
    expect(
      formatMediaMeta({
        media: buildMedia({ kind: 'video', created_at: '2026-11-24T09:00:00Z' }),
        timeZone: 'Europe/Paris',
      }),
    ).toBe('Vidéo · 24 nov.');
  });

  it('follows the day of the user', () => {
    const media = buildMedia({ created_at: '2026-12-01T23:30:00Z' });

    expect(formatMediaMeta({ media, timeZone: 'Europe/Paris' })).toBe('Photo · 2 déc.');
    expect(formatMediaMeta({ media, timeZone: 'America/New_York' })).toBe('Photo · 1 déc.');
  });

  it('falls back on Paris for an unknown time zone', () => {
    expect(formatMediaMeta({ media: buildMedia(), timeZone: 'Mars/Olympus' })).toBe(
      'Photo · 2 déc.',
    );
  });

  it.each([[''], ['pas une date']])('writes the kind alone for the date %j', (createdAt) => {
    expect(
      formatMediaMeta({ media: buildMedia({ created_at: createdAt }), timeZone: 'Europe/Paris' }),
    ).toBe('Photo');
  });
});

describe('formatChosenCount', () => {
  it.each([
    [0, 'Aucun média choisi'],
    [-1, 'Aucun média choisi'],
    [1, '1 sur 4 choisi'],
    [2, '2 sur 4 choisis'],
    [4, '4 sur 4 choisis'],
  ])('writes %i media', (count, label) => {
    expect(formatChosenCount(count)).toBe(label);
  });
});

describe('formatAddLabel', () => {
  it.each([
    [0, 'Ajouter le média'],
    [1, 'Ajouter le média'],
    [2, 'Ajouter 2 médias'],
    [4, 'Ajouter 4 médias'],
  ])('writes the button for %i media', (count, label) => {
    expect(formatAddLabel(count)).toBe(label);
  });
});

describe('getAltTextLabel', () => {
  it('keeps the label of the mockup for a single image', () => {
    expect(getAltTextLabel({ name: 'Le four', imageCount: 1 })).toBe(
      'Description de l’image pour les personnes malvoyantes',
    );
    expect(getAltTextLabel({ name: 'Le four', imageCount: 0 })).toBe(
      'Description de l’image pour les personnes malvoyantes',
    );
  });

  it('names the image when several are chosen', () => {
    expect(getAltTextLabel({ name: 'Le four', imageCount: 2 })).toBe(
      'Description de l’image pour les personnes malvoyantes · Le four',
    );
  });
});
