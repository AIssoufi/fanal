import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import type { ProblemIssue } from '../../../api/types';
import {
  getCommentHint,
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

  it('speaks of the planned time without a date', () => {
    expect(
      getDecisionTexts({ verdict: 'approved', firstName: 'Hugo', plannedOn: undefined }).text,
    ).toBe('Elle partira à l’heure prévue. Un e-mail prévient Hugo.');
  });

  it.each([undefined, ''])(
    'says that no one receives an e-mail for a first name %j',
    (firstName) => {
      expect(
        getDecisionTexts({ verdict: 'approved', firstName, plannedOn: 'le jeudi 10 décembre' })
          .text,
      ).toBe('Elle partira le jeudi 10 décembre. Personne ne reçoit d’e-mail.');
      expect(
        getDecisionTexts({ verdict: 'changes_requested', firstName, plannedOn: undefined }).text,
      ).toBe(
        'La publication revient dans les brouillons de l’espace. Personne ne reçoit d’e-mail.',
      );
    },
  );
});

describe('getCommentLabel, getCommentHint and getMissingCommentText', () => {
  it('speak to the member by their first name', () => {
    expect(getCommentLabel('Hugo')).toBe('Commentaire pour Hugo');
    expect(getCommentHint('Hugo')).toBeUndefined();
    expect(getMissingCommentText('Hugo')).toBe('Expliquez à Hugo ce qu’il faut changer.');
  });

  it.each([undefined, ''])('name no one for a first name %j', (firstName) => {
    expect(getCommentLabel(firstName)).toBe('Commentaire');
    expect(getCommentHint(firstName)).toBe(
      'La publication revient dans les brouillons de l’espace. Personne ne reçoit d’e-mail.',
    );
    expect(getMissingCommentText(firstName)).toBe('Expliquez ce qu’il faut changer.');
  });
});
