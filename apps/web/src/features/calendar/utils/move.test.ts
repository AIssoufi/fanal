import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import {
  checkMoveDate,
  getMoveFailure,
  getMoveRefusalText,
  getRefusalToast,
  isAhead,
  isMoveRefusal,
} from './move';

/** Time zone of the tests. */
const PARIS = 'Europe/Paris';

/** Thursday 3 December 2026, 9 h in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Builds an error of the API.
 *
 * @param params The status, and the code of the problem or of its refused value.
 * @returns The error.
 */
function apiError({ status, code, issue }: { status: number; code?: string; issue?: string }) {
  return new ApiError({
    status,
    problem: {
      type: `${PROBLEM_TYPE_BASE}${code ?? 'other'}`,
      title: 'Problem',
      status,
      ...(issue === undefined ? {} : { errors: [{ field: 'scheduled_at', code: issue }] }),
    },
  });
}

describe('getMoveFailure', () => {
  it.each([
    [{ status: 409, code: 'post-already-sent' }, 'sent'],
    [{ status: 409, code: 'post-changed' }, 'changed'],
    [{ status: 409, code: 'post-move-failed-post' }, 'failed'],
    [{ status: 403, code: 'role-not-allowed' }, 'role'],
    [{ status: 403, code: 'post-move-admin-only' }, 'adminOnly'],
    [{ status: 403, code: 'post-move-review-required' }, 'reviewRequired'],
    [{ status: 404, code: 'post-not-found' }, 'changed'],
    [{ status: 404 }, 'changed'],
    [{ status: 403 }, 'retry'],
    [{ status: 409 }, 'retry'],
    [{ status: 409, code: 'toString' }, 'retry'],
    [{ status: 422, code: 'invalid-request', issue: 'past_date' }, 'past'],
    [{ status: 422, code: 'invalid-request', issue: 'datetime_parsing' }, 'retry'],
    [{ status: 422, code: 'invalid-request' }, 'retry'],
    [{ status: 401 }, 'retry'],
    [{ status: 429 }, 'retry'],
    [{ status: 500 }, 'retry'],
  ])('reads %j as %s', (error, expected) => {
    expect(getMoveFailure(apiError(error))).toBe(expected);
  });

  it.each([new TypeError('Failed to fetch'), undefined, null, 'boom'])(
    'lets the user try again after %j',
    (error) => {
      expect(getMoveFailure(error)).toBe('retry');
    },
  );
});

describe('isMoveRefusal', () => {
  it.each(['changed', 'sent', 'failed', 'role', 'adminOnly', 'reviewRequired'] as const)(
    'takes %s as final',
    (failure) => {
      expect(isMoveRefusal(failure)).toBe(true);
    },
  );

  it.each(['past', 'retry'] as const)('leaves %s to the caller', (failure) => {
    expect(isMoveRefusal(failure)).toBe(false);
  });
});

describe('getRefusalToast', () => {
  it('says that the move was not saved, or that its undo was not, once the post changed', () => {
    expect(getRefusalToast({ refusal: 'changed' })).toMatch(/votre déplacement n’a pas été/u);
    expect(getRefusalToast({ refusal: 'changed', isUndo: true })).toMatch(
      /l’annulation n’a pas été enregistrée\.$/u,
    );
  });

  it.each(['sent', 'failed', 'role', 'adminOnly', 'reviewRequired'] as const)(
    'gives the same reason for a move and its undo: %s',
    (refusal) => {
      expect(getRefusalToast({ refusal, isUndo: true })).toBe(getRefusalToast({ refusal }));
    },
  );
});

describe('getMoveRefusalText', () => {
  it('explains the review of an approved post', () => {
    expect(getMoveRefusalText({ move: { allowed: false, reason: 'review_required' } })).toBe(
      'Une publication déjà validée ne se déplace pas. Annulez sa programmation pour changer la date, puis soumettez-la de nouveau.',
    );
  });

  it.each([
    undefined,
    {},
    { move: { allowed: true, reason: null } },
    { move: { allowed: false, reason: 'admin_only' as const } },
    { move: { allowed: false, reason: 'role_not_allowed' as const } },
  ])('says nothing for %j', (post) => {
    expect(getMoveRefusalText(post)).toBeUndefined();
  });
});

describe('checkMoveDate', () => {
  it('gives the new date in UTC', () => {
    expect(checkMoveDate({ date: '2026-12-05', time: '12:00', timeZone: PARIS, now: NOW })).toEqual(
      { scheduledAt: '2026-12-05T11:00:00.000Z' },
    );
  });

  it.each([
    ['', '12:00', 'missing'],
    ['2026-12-05', '', 'missing'],
    ['2026-12-02', '12:00', 'past'],
    ['2026-12-03', '09:00', 'past'],
  ])('refuses %j at %j: %s', (date, time, issue) => {
    expect(checkMoveDate({ date, time, timeZone: PARIS, now: NOW })).toEqual({ issue });
  });

  it('accepts the next minute', () => {
    expect(
      checkMoveDate({ date: '2026-12-03', time: '09:01', timeZone: PARIS, now: NOW }).issue,
    ).toBeUndefined();
  });
});

describe('isAhead', () => {
  it.each([
    ['2026-12-03T08:00:01Z', true],
    ['2026-12-03T08:00:00Z', false],
    ['not a date', false],
  ])('reads %s as %s', (value, expected) => {
    expect(isAhead({ value, now: NOW })).toBe(expected);
  });
});
