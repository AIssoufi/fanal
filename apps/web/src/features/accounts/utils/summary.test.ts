import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../../api/types';
import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import {
  formatAccountsSummary,
  formatAddedTitle,
  formatPublishedLabel,
  isExpiredAccount,
} from './summary';

/**
 * Returns the accounts of the mocks, the first ones expired.
 *
 * @param expiredCount How many of them expired.
 * @returns Copies of the accounts.
 */
function accountsWith(expiredCount: number): AccountResponse[] {
  return MOCK_ACCOUNTS.map((account, index) => ({
    ...account,
    status: index < expiredCount ? 'expired' : 'connected',
  }));
}

describe('isExpiredAccount', () => {
  it('tells an expired account', () => {
    expect(isExpiredAccount({ status: 'expired' })).toBe(true);
    expect(isExpiredAccount({ status: 'connected' })).toBe(false);
  });
});

describe('formatAccountsSummary', () => {
  it('tells accounts all up to date', () => {
    expect(formatAccountsSummary(accountsWith(0))).toBe('5 comptes, tous à jour');
  });

  it.each([
    [1, '5 comptes, 1 à reconnecter'],
    [2, '5 comptes, 2 à reconnecter'],
    [5, '5 comptes, 5 à reconnecter'],
  ])('counts %i account to reconnect', (expiredCount, summary) => {
    expect(formatAccountsSummary(accountsWith(expiredCount))).toBe(summary);
  });

  it('takes the singular for one account', () => {
    const [first] = accountsWith(0);
    const [expired] = accountsWith(1);

    expect(formatAccountsSummary(first ? [first] : [])).toBe('1 compte, à jour');
    expect(formatAccountsSummary(expired ? [expired] : [])).toBe('1 compte, 1 à reconnecter');
  });

  it('tells no account', () => {
    expect(formatAccountsSummary([])).toBe('Aucun compte');
    expect(formatAccountsSummary()).toBe('Aucun compte');
  });
});

describe('formatPublishedLabel', () => {
  it('names the month of the user', () => {
    expect(
      formatPublishedLabel({ now: new Date('2026-11-12T10:00:00Z'), timeZone: 'Europe/Paris' }),
    ).toBe('Publiées en nov.');
  });

  it('takes the month of the time zone of the user', () => {
    const now = new Date('2026-11-30T23:30:00Z');

    expect(formatPublishedLabel({ now, timeZone: 'Europe/Paris' })).toBe('Publiées en déc.');
    expect(formatPublishedLabel({ now, timeZone: 'America/New_York' })).toBe('Publiées en nov.');
  });

  it.each([
    ['2026-05-04T10:00:00Z', 'Publiées en mai'],
    ['2026-06-04T10:00:00Z', 'Publiées en juin'],
    ['2026-07-04T10:00:00Z', 'Publiées en juil.'],
  ])('writes the short month of %s', (now, label) => {
    expect(formatPublishedLabel({ now: new Date(now), timeZone: 'Europe/Paris' })).toBe(label);
  });

  it('follows Paris for a missing or unknown time zone', () => {
    const now = new Date('2026-11-30T23:30:00Z');

    expect(formatPublishedLabel({ now })).toBe('Publiées en déc.');
    expect(formatPublishedLabel({ now, timeZone: 'Mars/Olympus' })).toBe('Publiées en déc.');
  });

  it('counts an invalid date or no date as now', () => {
    const current = formatPublishedLabel({ timeZone: 'Europe/Paris' });

    expect(formatPublishedLabel({ now: new Date('demain'), timeZone: 'Europe/Paris' })).toBe(
      current,
    );
    expect(formatPublishedLabel()).toMatch(/^Publiées en \S+$/u);
  });
});

describe('formatAddedTitle', () => {
  it.each([
    ['linkedin', 'Compte LinkedIn ajouté'],
    ['x', 'Compte X ajouté'],
    ['youtube', 'Compte YouTube ajouté'],
  ])('names the network %s', (network, title) => {
    expect(formatAddedTitle(network)).toBe(title);
  });

  it.each([undefined, '', 'myspace'])('falls back without a known network (%s)', (network) => {
    expect(formatAddedTitle(network)).toBe('Compte ajouté');
  });
});
