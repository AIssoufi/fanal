import type { HashtagResponse } from '../../api/types';

/** Hashtags of Maison Lumen, as the Main mockup lists them under « Hashtags déjà utilisés par
 * l’équipe ». */
export const MOCK_HASHTAGS: readonly HashtagResponse[] = [
  { tag: '#artisanat', uses: 24 },
  { tag: '#luminaire', uses: 19 },
  { tag: '#faitmain', uses: 15 },
  { tag: '#verresouffle', uses: 11 },
  { tag: '#maisonlumen', uses: 9 },
  { tag: '#decoration', uses: 6 },
];

/** Hashtags that `GET /hashtags` returns without `limit`, as the API does. */
export const MOCK_DEFAULT_HASHTAG_COUNT = 20;

/** Most hashtags that `GET /hashtags` accepts to return, as the API does. */
export const MOCK_MAX_HASHTAG_COUNT = 100;

/** Problem of a limit out of range, as the API answers it. */
export const MOCK_INVALID_LIMIT = {
  status: 422,
  code: 'invalid-request',
  title: 'Invalid request',
} as const;
