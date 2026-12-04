import { describe, expect, it } from 'vitest';

import { MOCK_ALT_TEXT_MAX_LENGTH, MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from './constants';
import {
  findMockMedia,
  getMockPictureUrl,
  listMockMedia,
  readMockAltText,
  toMockMedia,
} from './utils';
import type { MockMediaState } from './types';

/**
 * Gives a state of the mocks with these descriptions written.
 *
 * @param altTexts Descriptions written, by id of media.
 * @returns The state.
 */
function stateWith(altTexts: [string, string | null][] = []): MockMediaState {
  return { altTexts: new Map(altTexts), uploaded: [] };
}

/** The photo of the Opaline lamp, described in the seeds. */
const LAMP = MOCK_MEDIA_SEEDS[0] ?? MOCK_MEDIA_SEEDS.at(-1);

describe('getMockPictureUrl', () => {
  it('draws an SVG with the name of the media', () => {
    const url = getMockPictureUrl('Le four');

    expect(url.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(url)).toContain('>Le four</text>');
  });

  it('escapes the characters that would break the SVG', () => {
    const svg = decodeURIComponent(getMockPictureUrl('<Verre & "ambre">'));

    expect(svg).toContain('&lt;Verre &amp; &quot;ambre&quot;&gt;');
    expect(svg).not.toContain('<Verre');
  });

  it('draws a picture without name', () => {
    expect(decodeURIComponent(getMockPictureUrl(''))).toContain('></text></svg>');
  });
});

describe('toMockMedia', () => {
  it('answers a media as the API does', () => {
    expect(LAMP && toMockMedia({ seed: LAMP, state: stateWith() })).toEqual({
      id: LAMP?.id,
      name: 'Suspension Opaline',
      kind: 'image',
      mime_type: 'image/jpeg',
      size: LAMP?.size,
      alt_text: MOCK_LAMP_ALT_TEXT,
      url: getMockPictureUrl('Suspension Opaline'),
      created_at: '2026-12-02T09:00:00Z',
    });
  });

  it.each([
    ['Lampe ambrée', 'Lampe ambrée'],
    [null, null],
  ])('prefers the description written %j', (written, altText) => {
    const state = stateWith([[LAMP?.id ?? '', written]]);

    expect(LAMP && toMockMedia({ seed: LAMP, state }).alt_text).toBe(altText);
  });
});

describe('listMockMedia', () => {
  it('lists the library the last uploaded first', () => {
    expect(listMockMedia(stateWith()).map(({ name }) => name)).toEqual([
      'Suspension Opaline',
      'Le four de l’atelier',
      'Verrier au travail',
      'Soufflage en accéléré',
      'Vitrine de la boutique',
      'Teintes ambre',
      'Montage d’une douille',
      'L’équipe Maison Lumen',
    ]);
  });
});

describe('findMockMedia', () => {
  it('finds a media of the library', () => {
    expect(findMockMedia({ mediaId: LAMP?.id, state: stateWith() })?.name).toBe(
      'Suspension Opaline',
    );
  });

  it.each([['inconnu'], [''], [undefined], [42]])('finds nothing for the id %j', (mediaId) => {
    expect(findMockMedia({ mediaId, state: stateWith() })).toBeUndefined();
  });
});

describe('readMockAltText', () => {
  it.each([
    [{ alt_text: '  Le four allumé ' }, { altText: 'Le four allumé' }],
    [{ alt_text: '   ' }, { altText: null }],
    [{ alt_text: '' }, { altText: null }],
    [{ alt_text: null }, { altText: null }],
    [{ alt_text: 'a'.repeat(MOCK_ALT_TEXT_MAX_LENGTH) }, { altText: 'a'.repeat(1000) }],
  ])('reads %j', (body, reading) => {
    expect(readMockAltText(body)).toEqual(reading);
  });

  it.each([
    [{}, 'missing'],
    [undefined, 'missing'],
    [null, 'missing'],
    ['Le four', 'missing'],
    [{ alt_text: 12 }, 'string_type'],
    [{ alt_text: 'a'.repeat(MOCK_ALT_TEXT_MAX_LENGTH + 1) }, 'string_too_long'],
  ])('refuses %j', (body, code) => {
    expect(readMockAltText(body)).toEqual({ issue: { field: 'alt_text', code } });
  });
});
