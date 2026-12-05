import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../api/types';
import { MOCK_NO_SETTINGS } from '../../mocks/accounts/constants';
import { mockAccountOn } from '../../test/accounts';
import { isReviewRequired } from './utils';

/** The Facebook page of the mocks, whose settings ask a review of the editors. */
const FACEBOOK = mockAccountOn('facebook');

/** The LinkedIn page of the mocks, whose settings ask none. */
const LINKEDIN = mockAccountOn('linkedin');

/**
 * Builds the LinkedIn page with a review flag that may come from a bad answer of the API.
 *
 * @param flag Value of `settings.requires_review`.
 * @returns The account.
 */
function linkedinWith(flag: unknown): AccountResponse {
  return {
    ...LINKEDIN,
    settings: { ...MOCK_NO_SETTINGS, requires_review: flag } as AccountResponse['settings'],
  };
}

/**
 * Builds the LinkedIn page with settings that a bad answer of the API may give.
 *
 * @param settings Settings of the account.
 * @returns The account.
 */
function linkedinWithSettings(settings: unknown): AccountResponse {
  return { ...LINKEDIN, settings: settings as AccountResponse['settings'] };
}

describe('isReviewRequired', () => {
  it('reviews every post of a member whose posts go through a review', () => {
    expect(isReviewRequired({ role: 'editor', requiresReview: true })).toBe(true);
    expect(
      isReviewRequired({
        role: 'editor',
        requiresReview: true,
        accounts: [linkedinWith(false)],
      }),
    ).toBe(true);
  });

  it('reviews the post of an editor on an account that asks it, among others', () => {
    const accounts = [linkedinWith(false), FACEBOOK];

    expect(isReviewRequired({ role: 'editor', requiresReview: false, accounts })).toBe(true);
  });

  it('lets an editor send out a post on accounts that ask no review, or on none', () => {
    expect(
      isReviewRequired({ role: 'editor', requiresReview: false, accounts: [linkedinWith(false)] }),
    ).toBe(false);
    expect(isReviewRequired({ role: 'editor', requiresReview: false, accounts: [] })).toBe(false);
    expect(isReviewRequired({ role: 'editor', requiresReview: false })).toBe(false);
  });

  it.each(['admin', 'viewer', 'Editor', undefined, null, 3])(
    'asks no review of the role %j on an account that asks one',
    (role) => {
      expect(isReviewRequired({ role, requiresReview: false, accounts: [FACEBOOK] })).toBe(false);
    },
  );

  it.each(['true', 1, null, undefined])('reads the flag %j of the session as no', (flag) => {
    expect(isReviewRequired({ role: 'editor', requiresReview: flag })).toBe(false);
  });

  it.each(['true', 1, null, undefined, false])('reads the flag %j of an account as no', (flag) => {
    expect(
      isReviewRequired({ role: 'editor', requiresReview: false, accounts: [linkedinWith(flag)] }),
    ).toBe(false);
  });

  it.each([undefined, null, 'oui', [], {}])(
    'reads the settings %j of an account as asking no review',
    (settings) => {
      const accounts = [linkedinWithSettings(settings)];

      expect(isReviewRequired({ role: 'editor', requiresReview: false, accounts })).toBe(false);
    },
  );

  it('reviews again the post of an editor that a review sent back, whatever its accounts', () => {
    const accounts = [linkedinWith(false)];

    expect(
      isReviewRequired({ role: 'editor', requiresReview: false, accounts, isSentBack: true }),
    ).toBe(true);
    expect(isReviewRequired({ role: 'editor', isSentBack: true })).toBe(true);
    expect(isReviewRequired({ role: 'admin', isSentBack: true })).toBe(false);
    expect(isReviewRequired({ role: 'viewer', isSentBack: true })).toBe(false);
  });

  it('answers no without any parameter', () => {
    expect(isReviewRequired({})).toBe(false);
  });
});
