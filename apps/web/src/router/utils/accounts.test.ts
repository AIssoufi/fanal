import { describe, expect, it } from 'vitest';

import { parseAccountsSearch } from './accounts';

/** Id of an account, as the API writes it. */
const ACCOUNT_ID = '7a1b2c3d-0005-4e5f-8a6b-1c2d3e4f5a60';

describe('parseAccountsSearch', () => {
  it('keeps the account just connected', () => {
    expect(parseAccountsSearch({ connecte: ACCOUNT_ID })).toEqual({ connecte: ACCOUNT_ID });
    expect(parseAccountsSearch({ connecte: ACCOUNT_ID.toUpperCase() })).toEqual({
      connecte: ACCOUNT_ID.toUpperCase(),
    });
  });

  it.each(['refus', 'expire', 'erreur'])('keeps the reason %s of a failure', (echec) => {
    expect(parseAccountsSearch({ echec })).toEqual({ echec });
  });

  it('prefers the account connected to a reason', () => {
    expect(parseAccountsSearch({ connecte: ACCOUNT_ID, echec: 'refus' })).toEqual({
      connecte: ACCOUNT_ID,
    });
  });

  it('reads a reason beside an id that is not one', () => {
    expect(parseAccountsSearch({ connecte: 'abc', echec: 'expire' })).toEqual({ echec: 'expire' });
  });

  it.each([
    ['nothing', {}],
    ['an id that is not one', { connecte: 'abc' }],
    ['an id with more', { connecte: `${ACCOUNT_ID}0` }],
    ['an empty id', { connecte: '' }],
    ['an id that is not text', { connecte: 42 }],
    ['an unknown reason', { echec: 'autre' }],
    ['a reason in capitals', { echec: 'REFUS' }],
    ['a reason that is not text', { echec: ['refus'] }],
    ['a null reason', { echec: null }],
    ['other parameters', { publication: ACCOUNT_ID }],
  ])('leaves out %s', (_case, search) => {
    expect(parseAccountsSearch(search)).toEqual({});
  });
});
