import type { MentionResponse } from '../../api/types';

/** Accounts of the directory of the Simulator, those of the Main mockup, in its order. */
export const MOCK_MENTIONS: readonly MentionResponse[] = [
  { name: 'Atelier des Verriers', handle: '@atelierverriers', network: 'x' },
  { name: 'Ville de Lyon', handle: '@villedelyon', network: 'x' },
  { name: 'Salon Maison & Objet', handle: '@maisonobjet', network: 'linkedin' },
  { name: 'Paul Garnier', handle: '@paulgarnier', network: 'linkedin' },
];

/** Accounts that `GET /mentions` returns without a `limit`, as the API does. */
export const MOCK_DEFAULT_MENTION_COUNT = 20;

/** Most accounts that one request may ask for, as the API allows. */
export const MOCK_MAX_MENTION_COUNT = 100;

/** Most characters of a search, as the API allows. */
export const MOCK_MAX_MENTION_QUERY_LENGTH = 100;

/** Problem of a limit out of range or of a search too long, as the API answers it. */
export const MOCK_INVALID_MENTION_REQUEST = {
  status: 422,
  code: 'invalid-request',
  title: 'Invalid request',
} as const;
