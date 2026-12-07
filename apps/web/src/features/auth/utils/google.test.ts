import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { getGoogleStartError } from './google';

/** Type of the problem of an API without the sign-in with Google. */
const UNAVAILABLE_TYPE = 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable';

describe('getGoogleStartError', () => {
  it('tells an API without the sign-in with Google from its problem', () => {
    const error = new ApiError({ status: 503, problem: { type: UNAVAILABLE_TYPE, status: 503 } });

    expect(getGoogleStartError(error)).toBe('indisponible');
  });

  it.each([
    ['a lost network', new TypeError('Failed to fetch')],
    ['a 503 without problem', new ApiError({ status: 503 })],
    [
      'an API without database',
      new ApiError({
        status: 503,
        problem: { type: 'https://fanal.issoufi.fr/problems/database-unavailable', status: 503 },
      }),
    ],
    [
      'the code of Google from another site',
      new ApiError({
        status: 503,
        problem: { type: 'https://example.com/problems/google-sign-in-unavailable', status: 503 },
      }),
    ],
    ['the lowest failure of the API, a 500', new ApiError({ status: 500 })],
    ['a 502', new ApiError({ status: 502 })],
    ['an error of another kind', new Error('boom')],
    ['a value that is not an error', 'failed'],
    ['nothing', undefined],
  ])('tells an API out of reach for %s', (_case, error) => {
    expect(getGoogleStartError(error)).toBe('unreachable');
  });

  it.each([
    ['a refused body', new ApiError({ status: 422 })],
    ['the highest refusal, a 499', new ApiError({ status: 499 })],
    ['too many requests', new ApiError({ status: 429, retryAfterSeconds: 60 })],
  ])('tells a failed sign-in for %s', (_case, error) => {
    expect(getGoogleStartError(error)).toBe('erreur');
  });
});
