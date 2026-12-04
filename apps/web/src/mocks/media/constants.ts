import type { MockMediaSeed } from './types';

/** Description of the first photo, as the MediaPicker mockup writes it. */
export const MOCK_LAMP_ALT_TEXT =
  'Suspension en verre soufflé ambré allumée au dessus d’une table en bois';

/**
 * Library of Maison Lumen, from the MediaPicker mockup: seven photos and a video, the photo of
 * the Opaline lamp already described.
 */
export const MOCK_MEDIA_SEEDS: readonly MockMediaSeed[] = [
  {
    id: '7c1e0a52-0001-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Suspension Opaline',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 2_457_600,
    altText: MOCK_LAMP_ALT_TEXT,
    createdAt: '2026-12-02T09:00:00Z',
  },
  {
    id: '7c1e0a52-0002-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Le four de l’atelier',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 1_843_200,
    altText: null,
    createdAt: '2026-11-28T10:00:00Z',
  },
  {
    id: '7c1e0a52-0003-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Verrier au travail',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 2_048_000,
    altText: null,
    createdAt: '2026-11-28T09:00:00Z',
  },
  {
    id: '7c1e0a52-0004-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Vitrine de la boutique',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 1_638_400,
    altText: null,
    createdAt: '2026-11-20T09:00:00Z',
  },
  {
    id: '7c1e0a52-0005-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Teintes ambre',
    kind: 'image',
    mimeType: 'image/png',
    size: 3_276_800,
    altText: null,
    createdAt: '2026-11-18T09:00:00Z',
  },
  {
    id: '7c1e0a52-0006-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Montage d’une douille',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 1_228_800,
    altText: null,
    createdAt: '2026-11-12T09:00:00Z',
  },
  {
    id: '7c1e0a52-0007-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'Soufflage en accéléré',
    kind: 'video',
    mimeType: 'video/mp4',
    size: 18_874_368,
    altText: null,
    createdAt: '2026-11-24T09:00:00Z',
  },
  {
    id: '7c1e0a52-0008-4b6d-8e2f-3a4b5c6d7e8f',
    name: 'L’équipe Maison Lumen',
    kind: 'image',
    mimeType: 'image/jpeg',
    size: 2_662_400,
    altText: null,
    createdAt: '2026-11-03T09:00:00Z',
  },
];

/** Problems of the mocks of the `/media` routes, as the API answers them. */
export const MOCK_MEDIA_PROBLEMS = {
  invalidRequest: { status: 422, code: 'invalid-request', title: 'Invalid request' },
  mediaNotFound: { status: 404, code: 'media-not-found', title: 'Media not found' },
  roleNotAllowed: { status: 403, code: 'role-not-allowed', title: 'Role not allowed' },
} as const;

/** Longest description of a media, the limit of X, as the API takes it. */
export const MOCK_ALT_TEXT_MAX_LENGTH = 1000;

/** Width and height of the picture of a media of the mocks, in pixels. */
export const MOCK_PICTURE_SIZE_PX = 400;

/** Width of a pair of stripes of the picture of a media of the mocks, as on the mockups, in pixels. */
export const MOCK_STRIPE_WIDTH_PX = 16;

/** Size of the name written on the picture of a media of the mocks, in pixels. */
export const MOCK_PICTURE_FONT_SIZE_PX = 22;

/** Weight of the name written on the picture of a media of the mocks, as the mockups write it. */
export const MOCK_PICTURE_FONT_WEIGHT = 600;

/** Margin of the name written on the picture of a media of the mocks, in pixels. */
export const MOCK_PICTURE_MARGIN_PX = 20;
