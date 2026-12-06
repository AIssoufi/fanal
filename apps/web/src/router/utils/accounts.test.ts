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

  it('keeps the account just reconnected', () => {
    expect(parseAccountsSearch({ reconnecte: ACCOUNT_ID })).toEqual({ reconnecte: ACCOUNT_ID });
  });

  it('prefers the account connected to the account reconnected, and that one to a reason', () => {
    expect(parseAccountsSearch({ connecte: ACCOUNT_ID, reconnecte: ACCOUNT_ID })).toEqual({
      connecte: ACCOUNT_ID,
    });
    expect(parseAccountsSearch({ reconnecte: ACCOUNT_ID, echec: 'refus' })).toEqual({
      reconnecte: ACCOUNT_ID,
    });
    expect(parseAccountsSearch({ connecte: 'abc', reconnecte: ACCOUNT_ID })).toEqual({
      reconnecte: ACCOUNT_ID,
    });
  });

  it('keeps the account to reconnect, after the account renewed and before a reason', () => {
    expect(parseAccountsSearch({ reconnecter: ACCOUNT_ID })).toEqual({ reconnecter: ACCOUNT_ID });
    expect(parseAccountsSearch({ reconnecte: ACCOUNT_ID, reconnecter: ACCOUNT_ID })).toEqual({
      reconnecte: ACCOUNT_ID,
    });
    expect(parseAccountsSearch({ reconnecter: ACCOUNT_ID, echec: 'refus' })).toEqual({
      reconnecter: ACCOUNT_ID,
    });
  });

  it.each(['', 'tiktok', '7a1b2c3d', 12, [ACCOUNT_ID]])(
    'leaves out an account to reconnect %j that is not an id',
    (reconnecter) => {
      expect(parseAccountsSearch({ reconnecter })).toEqual({});
    },
  );

  it.each(['refus', 'expire', 'erreur'])('keeps the reason %s of a failure', (echec) => {
    expect(parseAccountsSearch({ echec })).toEqual({ echec });
  });

  it('keeps the network that answered with the error', () => {
    expect(parseAccountsSearch({ echec: 'refus', reseau: 'linkedin' })).toEqual({
      echec: 'refus',
      reseau: 'linkedin',
    });
  });

  it.each([undefined, '', 'myspace', 3, ['x']])('leaves out the network %j', (reseau) => {
    expect(parseAccountsSearch({ echec: 'refus', reseau })).toEqual({ echec: 'refus' });
  });

  it('leaves out a network without a reason', () => {
    expect(parseAccountsSearch({ reseau: 'linkedin' })).toEqual({});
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
    ['an account reconnected that is not one', { reconnecte: 'abc' }],
    ['an empty account reconnected', { reconnecte: '' }],
    ['an account reconnected that is not text', { reconnecte: [ACCOUNT_ID] }],
    ['an unknown reason', { echec: 'autre' }],
    ['a reason in capitals', { echec: 'REFUS' }],
    ['a reason that is not text', { echec: ['refus'] }],
    ['a null reason', { echec: null }],
    ['other parameters', { publication: ACCOUNT_ID }],
  ])('leaves out %s', (_case, search) => {
    expect(parseAccountsSearch(search)).toEqual({});
  });
});
