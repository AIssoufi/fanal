import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import { getCancelRefusal, isDecisionNotCancellable } from './cancel';

/** Time of the display: Friday 11 December 2026, 10:00 in Paris. */
const NOW = Date.parse('2026-12-11T09:00:00Z');

/** Planned date of « Nouvelles suspensions »: Thursday 10 December 2026, 09:30 in Paris. */
const PLANNED_AT = '2026-12-10T08:30:00Z';

/** Shared parameters of the refusals. */
const BASE = { now: NOW } as const;

/** Last words of every refusal. */
const FINAL = 'Votre décision ne peut plus être annulée.';

/**
 * Builds a refusal of the API.
 *
 * @param code Code of its problem.
 * @returns The error that the typed client throws.
 */
function refusal(code: string): ApiError {
  const problem = { type: `${PROBLEM_TYPE_BASE}${code}`, title: 'Conflict', status: 409 };
  return new ApiError({ status: 409, problem });
}

describe('isDecisionNotCancellable', () => {
  it('recognizes 409 decision-not-cancellable', () => {
    expect(isDecisionNotCancellable(refusal('decision-not-cancellable'))).toBe(true);
  });

  it.each([
    ['another code', refusal('post-not-found')],
    ['a lost connection', new TypeError('Failed to fetch')],
    ['nothing', undefined],
  ])('rejects %s', (_label, error) => {
    expect(isDecisionNotCancellable(error)).toBe(false);
  });
});

describe('getCancelRefusal', () => {
  it('tells that the planned date of an approved post passed', () => {
    expect(getCancelRefusal({ ...BASE, verdict: 'approved', scheduledAt: PLANNED_AT })).toEqual({
      text: `La date prévue de la publication est passée. ${FINAL}`,
      isPastDate: true,
    });
  });

  it('counts a planned date reached at the time of the display as passed', () => {
    const atNow = new Date(NOW).toISOString();

    expect(getCancelRefusal({ ...BASE, verdict: 'approved', scheduledAt: atNow }).isPastDate).toBe(
      true,
    );
    const justAfter = new Date(NOW + 1).toISOString();
    expect(
      getCancelRefusal({ ...BASE, verdict: 'approved', scheduledAt: justAfter }).isPastDate,
    ).toBe(false);
  });

  it('names the member who took back a post sent back', () => {
    const params = {
      ...BASE,
      verdict: 'changes_requested',
      submitterName: ' Hugo Martin ',
    } as const;

    expect(getCancelRefusal(params)).toEqual({
      text: `Hugo Martin a déjà repris la publication. ${FINAL}`,
      isPastDate: false,
    });
  });

  it.each([
    [
      'an approved post whose date is ahead',
      { verdict: 'approved', scheduledAt: '2026-12-12T09:00:00Z' },
    ],
    ['an approved post without a date', { verdict: 'approved', scheduledAt: null }],
    ['an approved post with a malformed date', { verdict: 'approved', scheduledAt: 'demain' }],
    ['a post sent back without a name', { verdict: 'changes_requested' }],
    ['a post sent back with a blank name', { verdict: 'changes_requested', submitterName: ' ' }],
  ] as const)('tells that %s changed', (_label, params) => {
    expect(getCancelRefusal({ ...BASE, ...params })).toEqual({
      text: `La publication a changé depuis votre décision. ${FINAL}`,
      isPastDate: false,
    });
  });

  it('tells that the post changed when the time of the display is not one', () => {
    const params = {
      ...BASE,
      now: Number.NaN,
      verdict: 'approved',
      scheduledAt: PLANNED_AT,
    } as const;

    expect(getCancelRefusal(params).isPastDate).toBe(false);
  });
});
