import { themeValues } from '@fanal/tokens';

import type { MediaResponse } from '../../api/types';
import {
  MOCK_ALT_TEXT_MAX_LENGTH,
  MOCK_MEDIA_SEEDS,
  MOCK_PICTURE_FONT_SIZE_PX,
  MOCK_PICTURE_FONT_WEIGHT,
  MOCK_PICTURE_MARGIN_PX,
  MOCK_PICTURE_SIZE_PX,
  MOCK_STRIPE_WIDTH_PX,
} from './constants';
import type { MockMediaSeed, MockMediaState } from './types';

/** Characters that the text of an SVG must escape. */
const SVG_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

/**
 * Draws the picture of a media of the mocks: the stripes of the mockups with its name, as an SVG
 * address that needs no file.
 *
 * @param name Name of the media, written on the picture.
 * @returns An address `data:image/svg+xml,…`.
 */
export function getMockPictureUrl(name: string): string {
  const { surfaceSunken, border, inkSoft } = themeValues.light.color;
  const text = name.replace(/[&<>"]/g, (character) => SVG_ESCAPES[character] ?? character);
  const size = String(MOCK_PICTURE_SIZE_PX);
  const stripe = String(MOCK_STRIPE_WIDTH_PX);
  const half = String(MOCK_STRIPE_WIDTH_PX / 2);
  const margin = String(MOCK_PICTURE_MARGIN_PX);
  const baseline = String(MOCK_PICTURE_SIZE_PX - MOCK_PICTURE_MARGIN_PX);
  const fontSize = String(MOCK_PICTURE_FONT_SIZE_PX);
  const fontWeight = String(MOCK_PICTURE_FONT_WEIGHT);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">`,
    `<defs><pattern id="s" width="${stripe}" height="${stripe}" patternUnits="userSpaceOnUse" `,
    'patternTransform="rotate(45)">',
    `<rect width="${half}" height="${stripe}" fill="${surfaceSunken}"/>`,
    `<rect x="${half}" width="${half}" height="${stripe}" fill="${border}"/>`,
    '</pattern></defs>',
    `<rect width="${size}" height="${size}" fill="url(#s)"/>`,
    `<text x="${margin}" y="${baseline}" font-family="sans-serif" font-size="${fontSize}" `,
    `font-weight="${fontWeight}" fill="${inkSoft}">${text}</text></svg>`,
  ].join('');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Parameters of {@link toMockMedia}. */
export interface ToMockMediaParams {
  /** Media of the mocks. */
  seed: MockMediaSeed;
  /** State of the mocks, whose description wins over that of the seed. */
  state: MockMediaState;
}

/**
 * Builds the media that the API answers from a media of the mocks.
 *
 * @param params The media and the state of the mocks.
 * @returns The media, with the address of its picture.
 */
export function toMockMedia({ seed, state }: ToMockMediaParams): MediaResponse {
  const altText = state.altTexts.has(seed.id)
    ? (state.altTexts.get(seed.id) ?? null)
    : seed.altText;
  return {
    id: seed.id,
    name: seed.name,
    kind: seed.kind,
    mime_type: seed.mimeType,
    size: seed.size,
    alt_text: altText,
    url: getMockPictureUrl(seed.name),
    created_at: seed.createdAt,
  };
}

/**
 * Lists the library of the mocks as `GET /media` does, the media uploaded through the mocks with
 * the others: the last uploaded first.
 *
 * @param state State of the mocks.
 * @returns The media, with their descriptions.
 */
export function listMockMedia(state: MockMediaState): MediaResponse[] {
  return [...state.uploaded, ...MOCK_MEDIA_SEEDS]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((seed) => toMockMedia({ seed, state }));
}

/** Parameters of {@link findMockMedia}. */
export interface FindMockMediaParams {
  /** Id of the media, as the request gives it. */
  mediaId: unknown;
  /** State of the mocks. */
  state: MockMediaState;
}

/**
 * Finds a media of the library of the mocks, one uploaded through the mocks too.
 *
 * @param params The id asked and the state of the mocks.
 * @returns The media, or `undefined` for an id that names none.
 */
export function findMockMedia({ mediaId, state }: FindMockMediaParams): MediaResponse | undefined {
  const seed = [...state.uploaded, ...MOCK_MEDIA_SEEDS].find(({ id }) => id === mediaId);
  return seed && toMockMedia({ seed, state });
}

/** What {@link readMockAltText} read from a body. */
export type MockAltTextReading =
  | { altText: string | null; issue?: never }
  | { altText?: never; issue: { field: string; code: string } };

/**
 * Reads the description of `PATCH /media/{media_id}` as the API does: it loses its surrounding
 * blanks, and a blank one clears it.
 *
 * @param body Body of the request, of any shape.
 * @returns The description to keep, or the issue of a body that the API refuses.
 * @example readMockAltText({ alt_text: '  Le four ' }) // { altText: 'Le four' }
 */
export function readMockAltText(body: unknown): MockAltTextReading {
  const hasAltText = typeof body === 'object' && body !== null && 'alt_text' in body;
  if (!hasAltText) {
    return { issue: { field: 'alt_text', code: 'missing' } };
  }
  const { alt_text: altText } = body;
  if (altText === null) {
    return { altText: null };
  }
  if (typeof altText !== 'string') {
    return { issue: { field: 'alt_text', code: 'string_type' } };
  }
  if (altText.length > MOCK_ALT_TEXT_MAX_LENGTH) {
    return { issue: { field: 'alt_text', code: 'string_too_long' } };
  }
  const trimmed = altText.trim();
  return { altText: trimmed === '' ? null : trimmed };
}
