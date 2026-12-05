import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import type { AccountListResponse } from '../../../api/types';
import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import {
  formatDisconnectConsequence,
  formatDisconnectWarning,
  readDisconnectionFailure,
  removeAccount,
} from './disconnection';

/** End of every confirmation: the statistics stay. */
const STATS_KEPT = 'Les statistiques passées sont conservées.';

/** Message of a disconnection that failed. */
const FAILED = 'Le compte n’a pas pu être déconnecté. Réessayez.';

/**
 * Builds the error of a refused disconnection, as the client of the API throws it.
 *
 * @param params The status and the code of the problem.
 * @returns The error.
 */
function refusal({ status, code }: { status: number; code?: string }): ApiError {
  const type = code ? `https://fanal.issoufi.fr/problems/${code}` : 'about:blank';
  return new ApiError({ status, problem: { type, title: 'Refused', status } });
}

describe('formatDisconnectWarning', () => {
  it.each([
    ['facebook', 'Fanal ne pourra plus publier sur cette page.'],
    ['youtube', 'Fanal ne pourra plus publier sur cette chaîne.'],
    ['linkedin', 'Fanal ne pourra plus publier sur ce compte.'],
    ['tiktok', 'Fanal ne pourra plus publier sur ce compte.'],
    ['x', 'Fanal ne pourra plus publier sur ce compte.'],
  ])('calls a %s account as its network does', (network, warning) => {
    expect(formatDisconnectWarning(network)).toBe(warning);
  });

  it.each([undefined, '', 'mastodon', 'Facebook'])(
    'calls the account of an unknown network « ce compte » (%#)',
    (network) => {
      expect(formatDisconnectWarning(network)).toBe('Fanal ne pourra plus publier sur ce compte.');
    },
  );
});

describe('formatDisconnectConsequence', () => {
  it('tells the scheduled posts of the mockup', () => {
    expect(formatDisconnectConsequence(6)).toBe(
      `Les 6 publications programmées sur ce compte repasseront en brouillon. ${STATS_KEPT}`,
    );
  });

  it('tells two posts in the plural', () => {
    expect(formatDisconnectConsequence(2)).toBe(
      `Les 2 publications programmées sur ce compte repasseront en brouillon. ${STATS_KEPT}`,
    );
  });

  it('tells a single post in the singular', () => {
    expect(formatDisconnectConsequence(1)).toBe(
      `La publication programmée sur ce compte repassera en brouillon. ${STATS_KEPT}`,
    );
  });

  it('tells that no post is scheduled', () => {
    expect(formatDisconnectConsequence(0)).toBe(
      `Aucune publication n’est programmée sur ce compte. ${STATS_KEPT}`,
    );
  });

  it.each([undefined, null, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '6', {}])(
    'tells the posts without a count for a value that is not one (%#)',
    (scheduled) => {
      expect(formatDisconnectConsequence(scheduled)).toBe(
        `Les publications programmées sur ce compte repasseront en brouillon. ${STATS_KEPT}`,
      );
    },
  );
});

describe('removeAccount', () => {
  /** The five accounts of Maison Lumen. */
  const list: AccountListResponse = { items: [...MOCK_ACCOUNTS] };

  it('takes the account out, and keeps the others in their order', () => {
    const [facebook, ...others] = MOCK_ACCOUNTS;

    const result = removeAccount({ list, accountId: facebook?.id ?? '' });

    expect(result?.items).toEqual(others);
    expect(list.items).toHaveLength(5);
  });

  it('keeps every account for an id that the list does not hold', () => {
    expect(removeAccount({ list, accountId: 'unknown' })?.items).toEqual(MOCK_ACCOUNTS);
  });

  it('keeps an empty list empty', () => {
    expect(removeAccount({ list: { items: [] }, accountId: 'unknown' })).toEqual({ items: [] });
  });

  it('gives nothing before the first read of the list', () => {
    expect(removeAccount({ list: undefined, accountId: 'unknown' })).toBeUndefined();
  });
});

describe('readDisconnectionFailure', () => {
  it('counts an account disconnected already as done', () => {
    expect(
      readDisconnectionFailure(refusal({ status: 404, code: 'account-not-found' })),
    ).toBeUndefined();
  });

  it('tells a member who is not an admin that only admins change an account', () => {
    expect(readDisconnectionFailure(refusal({ status: 403, code: 'role-not-allowed' }))).toBe(
      'Seuls les administrateurs peuvent changer les paramètres d’un compte.',
    );
  });

  it.each([
    refusal({ status: 404 }),
    refusal({ status: 403, code: 'no-workspace' }),
    refusal({ status: 422, code: 'invalid-request' }),
    refusal({ status: 503 }),
    new ApiError({ status: 500, problem: undefined }),
    new TypeError('Failed to fetch'),
    undefined,
    'error',
  ])('asks to try again after any other failure (%#)', (error) => {
    expect(readDisconnectionFailure(error)).toBe(FAILED);
  });
});
