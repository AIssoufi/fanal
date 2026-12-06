import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import type { ProblemIssue } from '../../../api/types';
import {
  getCommentLabel,
  getDecisionTexts,
  getMissingCommentText,
  toDecisionOutcome,
} from './decision';

/**
 * Builds the error of a refused decision.
 *
 * @param params Status, code of the problem and issues of the body.
 * @returns The error.
 */
function refusal({
  status,
  code,
  errors,
}: {
  status: number;
  code?: string;
  errors?: ProblemIssue[];
}): ApiError {
  const type = code === undefined ? undefined : `${PROBLEM_TYPE_BASE}${code}`;
  return new ApiError({ status, problem: { type, status, errors } });
}

describe('toDecisionOutcome', () => {
  it.each([
    ['post-not-pending-review', 409, 'decided'],
    ['post-not-found', 404, 'decided'],
    ['role-not-allowed', 403, 'failed'],
    ['review-required', 403, 'failed'],
  ])('reads %s as %s', (code, status, outcome) => {
    expect(toDecisionOutcome(refusal({ status, code }))).toBe(outcome);
  });

  it('reads a date passed meanwhile', () => {
    const error = refusal({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'scheduled_at', code: 'past_date' }],
    });

    expect(toDecisionOutcome(error)).toBe('pastDate');
  });

  it.each([
    [[{ field: 'body', code: 'no_text' }]],
    [[{ field: 'account_ids', code: 'no_account' }]],
    [[]],
    [undefined],
  ])('reads a post that cannot go out as it is, for %j', (errors) => {
    expect(toDecisionOutcome(refusal({ status: 422, code: 'invalid-request', errors }))).toBe(
      'notReady',
    );
  });

  it.each([['blank_comment'], ['string_too_long']])('reads a comment refused for %s', (code) => {
    const error = refusal({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'comment', code }],
    });

    expect(toDecisionOutcome(error)).toBe('commentRefused');
  });

  it.each([
    ['a lost connection', new TypeError('Failed to fetch')],
    ['a server error', new ApiError({ status: 503 })],
    ['a problem without code', refusal({ status: 422 })],
    ['anything else', 'oups'],
    ['nothing', undefined],
  ])('reads %s as failed', (_case, error) => {
    expect(toDecisionOutcome(error)).toBe('failed');
  });
});

describe('getDecisionTexts', () => {
  it('tells an approval, as the mockup', () => {
    expect(
      getDecisionTexts({
        verdict: 'approved',
        firstName: 'Hugo',
        plannedOn: 'le jeudi 10 décembre à 09 h 30',
      }),
    ).toEqual({
      title: 'Publication validée',
      text: 'Elle partira le jeudi 10 décembre à 09 h 30. Un e-mail prévient Hugo.',
    });
  });

  it('tells a request of changes, as the mockup', () => {
    expect(
      getDecisionTexts({ verdict: 'changes_requested', firstName: 'Hugo', plannedOn: undefined }),
    ).toEqual({
      title: 'Modifications demandées',
      text: 'Hugo reçoit votre commentaire. La publication revient dans ses brouillons jusqu’à sa nouvelle soumission.',
    });
  });

  it('speaks of the author without a name, and of the planned time without a date', () => {
    expect(
      getDecisionTexts({ verdict: 'approved', firstName: undefined, plannedOn: undefined }).text,
    ).toBe('Elle partira à l’heure prévue. Un e-mail prévient l’auteur.');
    expect(
      getDecisionTexts({ verdict: 'changes_requested', firstName: undefined, plannedOn: '' }).text,
    ).toMatch(/^L’auteur reçoit votre commentaire\./u);
  });
});

describe('getCommentLabel and getMissingCommentText', () => {
  it('speak to the member by their first name', () => {
    expect(getCommentLabel('Hugo')).toBe('Commentaire pour Hugo');
    expect(getMissingCommentText('Hugo')).toBe('Expliquez à Hugo ce qu’il faut changer.');
  });

  it('speak of the author without a name', () => {
    expect(getCommentLabel(undefined)).toBe('Commentaire pour l’auteur');
    expect(getMissingCommentText(undefined)).toBe('Expliquez à l’auteur ce qu’il faut changer.');
  });
});
