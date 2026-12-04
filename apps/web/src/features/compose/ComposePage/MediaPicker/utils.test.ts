import { describe, expect, it } from 'vitest';

import type { MediaResponse } from '../../../../api/types';
import { addLibraryMedia, getAltTextChanges, replaceLibraryMedia } from './utils';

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

describe('getAltTextChanges', () => {
  const lamp = buildMedia({ alt_text: 'Lampe ambrée' });
  const oven = buildMedia({ id: 'oven', name: 'Le four' });
  const video = buildMedia({ id: 'video', kind: 'video' });

  it('saves the typed descriptions that changed, without their blanks', () => {
    expect(
      getAltTextChanges({
        media: [lamp, oven],
        altTexts: { lamp: 'Lampe allumée', oven: '  Le four  ' },
      }),
    ).toEqual([
      { mediaId: 'lamp', altText: 'Lampe allumée' },
      { mediaId: 'oven', altText: 'Le four' },
    ]);
  });

  it('clears a description typed blank', () => {
    expect(getAltTextChanges({ media: [lamp], altTexts: { lamp: '   ' } })).toEqual([
      { mediaId: 'lamp', altText: null },
    ]);
  });

  it('leaves out what did not change, a video and the media not typed', () => {
    expect(
      getAltTextChanges({
        media: [lamp, oven, video],
        altTexts: { lamp: ' Lampe ambrée ', oven: '', video: 'Soufflage' },
      }),
    ).toEqual([]);
    expect(getAltTextChanges({ media: [lamp, oven], altTexts: {} })).toEqual([]);
    expect(getAltTextChanges({ media: [], altTexts: { lamp: 'Lampe' } })).toEqual([]);
  });
});

describe('addLibraryMedia', () => {
  const lamp = buildMedia();
  const oven = buildMedia({ id: 'oven' });
  const video = buildMedia({ id: 'video', kind: 'video' });

  it('puts the media uploaded first, the last one first', () => {
    expect(addLibraryMedia({ library: { items: [lamp] }, added: [oven, video] })).toEqual({
      items: [video, oven, lamp],
    });
  });

  it('repeats no media, and keeps the library without upload', () => {
    expect(addLibraryMedia({ library: { items: [oven, lamp] }, added: [oven] })).toEqual({
      items: [oven, lamp],
    });
    expect(addLibraryMedia({ library: { items: [lamp] }, added: [] })).toEqual({ items: [lamp] });
  });

  it('starts a library before it was read', () => {
    expect(addLibraryMedia({ library: undefined, added: [oven] })).toEqual({ items: [oven] });
  });
});

describe('replaceLibraryMedia', () => {
  const lamp = buildMedia();
  const oven = buildMedia({ id: 'oven' });

  it('puts the changed media at their place', () => {
    const described = { ...oven, alt_text: 'Le four allumé' };

    expect(replaceLibraryMedia({ library: { items: [lamp, oven] }, changed: [described] })).toEqual(
      { items: [lamp, described] },
    );
  });

  it('keeps the library without change, and ignores a media it does not hold', () => {
    const library = { items: [lamp] };

    expect(replaceLibraryMedia({ library, changed: [] })).toEqual(library);
    expect(replaceLibraryMedia({ library, changed: [oven] })).toEqual(library);
  });

  it('gives nothing before the library was read', () => {
    expect(replaceLibraryMedia({ library: undefined, changed: [lamp] })).toBeUndefined();
  });
});
