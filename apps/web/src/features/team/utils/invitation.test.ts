import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { getEmailError, toInvitationRequest, toInviteIssue } from './invitation';

/** Base of the types of the problems of the API. */
const PROBLEM_TYPE_BASE = 'https://fanal.issoufi.fr/problems/';

/**
 * Builds a refusal of the API.
 *
 * @param params The status, the code of the problem and the refused fields.
 * @returns The error that the client throws.
 */
function refusal({
  status,
  code,
  fields = [],
}: {
  status: number;
  code?: string;
  fields?: string[];
}): ApiError {
  return new ApiError({
    status,
    problem: {
      ...(code !== undefined && { type: `${PROBLEM_TYPE_BASE}${code}` }),
      errors: fields.map((field) => ({ field, code: 'value_error' })),
    },
  });
}

describe('toInvitationRequest', () => {
  it('sends the address without its blanks and the review of an editor', () => {
    expect(
      toInvitationRequest({ email: ' lea@maisonlumen.fr ', role: 'editor', requiresReview: true }),
    ).toEqual({ email: 'lea@maisonlumen.fr', role: 'editor', requires_review: true });
  });

  it.each(['admin', 'viewer'] as const)('sends no review for a %s', (role) => {
    expect(
      toInvitationRequest({ email: 'lea@maisonlumen.fr', role, requiresReview: true }),
    ).toEqual({ email: 'lea@maisonlumen.fr', role, requires_review: false });
  });

  it('sends no review when the box is unticked', () => {
    expect(
      toInvitationRequest({ email: 'lea@maisonlumen.fr', role: 'editor', requiresReview: false })
        .requires_review,
    ).toBe(false);
  });
});

describe('toInviteIssue', () => {
  it('tells a member of the workspace', () => {
    expect(toInviteIssue(refusal({ status: 409, code: 'already-member' }))).toBe('alreadyMember');
  });

  it('tells an account of another workspace', () => {
    expect(toInviteIssue(refusal({ status: 409, code: 'member-elsewhere' }))).toBe(
      'memberElsewhere',
    );
  });

  it('tells an address that the API refused', () => {
    expect(
      toInviteIssue(refusal({ status: 422, code: 'invalid-request', fields: ['email'] })),
    ).toBe('invalidEmail');
  });

  it.each([
    ['another refused field', refusal({ status: 422, code: 'invalid-request', fields: ['role'] })],
    ['a role not allowed', refusal({ status: 403, code: 'role-not-allowed' })],
    ['a server error', refusal({ status: 503 })],
    ['an unreachable API', new TypeError('Failed to fetch')],
    ['nothing', undefined],
  ])('tells a failure for %s', (_case, error) => {
    expect(toInviteIssue(error)).toBe('failed');
  });
});

describe('getEmailError', () => {
  it.each([
    ['invalidEmail', 'Saisissez une adresse e-mail complète, par exemple lea@maisonlumen.fr.'],
    ['alreadyMember', 'Cette personne fait déjà partie de l’équipe.'],
    [
      'memberElsewhere',
      'Cette adresse a déjà un compte dans un autre espace de travail. Fanal ne permet qu’un espace par compte.',
    ],
  ] as const)('writes %s under the address', (issue, message) => {
    expect(getEmailError(issue)).toBe(message);
  });

  it('leaves a failure and no issue out of the address field', () => {
    expect(getEmailError('failed')).toBeUndefined();
    expect(getEmailError(undefined)).toBeUndefined();
  });
});
