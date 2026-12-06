import { describe, expect, it } from 'vitest';

import type { ConnectionState } from '../types';
import { formatAccountsSummary, formatAddedTitle, formatPublishedLabel } from './summary';

/** Number of accounts of the Accounts mockup. */
const ACCOUNT_COUNT = 5;

/**
 * Returns the states of five accounts, the first ones to reconnect: expired, then expiring.
 *
 * @param toReconnectCount How many of them ask to be reconnected.
 * @returns The states.
 */
function accountsWith(toReconnectCount: number): ConnectionState[] {
  return Array.from({ length: ACCOUNT_COUNT }, (_, index): ConnectionState => {
    if (index >= toReconnectCount) {
      return { kind: 'connected' };
    }
    return index % 2 === 0 ? { kind: 'expired' } : { kind: 'expiring', days: 5 };
  });
}

describe('formatAccountsSummary', () => {
  it('tells accounts all up to date', () => {
    expect(formatAccountsSummary(accountsWith(0))).toBe('5 comptes connectés');
  });

  it.each([
    [1, '5 comptes, 1 à reconnecter'],
    [2, '5 comptes, 2 à reconnecter'],
    [5, '5 comptes, 5 à reconnecter'],
  ])('counts %i account to reconnect', (expiredCount, summary) => {
    expect(formatAccountsSummary(accountsWith(expiredCount))).toBe(summary);
  });

  it('takes the singular for one account', () => {
    expect(formatAccountsSummary([{ kind: 'connected' }])).toBe('1 compte connecté');
    expect(formatAccountsSummary([{ kind: 'expired' }])).toBe('1 compte, 1 à reconnecter');
    expect(formatAccountsSummary([{ kind: 'expiring', days: 0 }])).toBe(
      '1 compte, 1 à reconnecter',
    );
  });

  it('tells no account', () => {
    expect(formatAccountsSummary([])).toBe('Aucun compte connecté');
    expect(formatAccountsSummary()).toBe('Aucun compte connecté');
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
    ['linkedin', 'Compte LinkedIn connecté'],
    ['x', 'Compte X connecté'],
    ['youtube', 'Compte YouTube connecté'],
  ])('names the network %s', (network, title) => {
    expect(formatAddedTitle(network)).toBe(title);
  });

  it.each([undefined, '', 'myspace'])('falls back without a known network (%s)', (network) => {
    expect(formatAddedTitle(network)).toBe('Compte connecté');
  });
});
