import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../../../api/ApiError';
import { toDeletionOutcome } from './utils';

/**
 * Builds the error of a refused deletion, as the client of the API throws it.
 *
 * @param params The status and the code of the problem.
 * @returns The error.
 */
function refusal({ status, code }: { status: number; code?: string }): ApiError {
  const type = code ? `https://fanal.issoufi.fr/problems/${code}` : 'about:blank';
  return new ApiError({ status, problem: { type, title: 'Refused', status } });
}

describe('toDeletionOutcome', () => {
  it('counts a draft that another member deleted first as gone', () => {
    expect(toDeletionOutcome(refusal({ status: 404, code: 'post-not-found' }))).toBe('gone');
  });

  it('keeps a draft that left the drafts', () => {
    expect(toDeletionOutcome(refusal({ status: 409, code: 'post-not-editable' }))).toBe('locked');
  });

  it.each([
    ['a refused role', refusal({ status: 403, code: 'role-not-allowed' })],
    ['a server error', refusal({ status: 500 })],
    ['a problem without code', refusal({ status: 404 })],
    ['another code', refusal({ status: 409, code: 'post-conflict' })],
    ['a lost connection', new TypeError('Failed to fetch')],
    ['an unknown error', new Error('Boom')],
    ['nothing', undefined],
    ['a text', 'post-not-found'],
  ])('fails on %s', (_name, error) => {
    expect(toDeletionOutcome(error)).toBe('failed');
  });
});
