import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { getDemoError } from './demo';

/** Type of the problem of a demo without data. */
const DEMO_UNAVAILABLE_TYPE = 'https://fanal.issoufi.fr/problems/demo-unavailable';

describe('getDemoError', () => {
  it('tells a demo without data from its problem', () => {
    const error = new ApiError({
      status: 503,
      problem: { type: DEMO_UNAVAILABLE_TYPE, status: 503 },
    });

    expect(getDemoError(error)).toBe('unavailable');
  });

  it.each([undefined, 0, 3600])('tells too many demos from a 429, waiting %j seconds', (wait) => {
    expect(getDemoError(new ApiError({ status: 429, retryAfterSeconds: wait }))).toBe('tooMany');
  });

  it.each([
    ['a 503 without problem', new ApiError({ status: 503 })],
    [
      'a 503 of another problem',
      new ApiError({
        status: 503,
        problem: { type: 'https://fanal.issoufi.fr/problems/other', status: 503 },
      }),
    ],
    [
      'the code of the demo from another site',
      new ApiError({
        status: 503,
        problem: { type: 'https://example.com/problems/demo-unavailable', status: 503 },
      }),
    ],
    ['a 500', new ApiError({ status: 500 })],
    ['a 502', new ApiError({ status: 502 })],
    ['a 403', new ApiError({ status: 403 })],
    ['a 428, one below the limit status', new ApiError({ status: 428 })],
    ['a 430, one above the limit status', new ApiError({ status: 430 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['an unknown error', new Error('boom')],
    ['undefined', undefined],
    ['null', null],
    ['a text', 'demo-unavailable'],
    ['a plain object', { status: 429 }],
  ])('tells a failure for %s', (_case, error) => {
    expect(getDemoError(error)).toBe('failed');
  });
});
