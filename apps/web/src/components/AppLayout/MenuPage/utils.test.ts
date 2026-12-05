import { describe, expect, it } from 'vitest';

import type { AccountResponse, Role } from '../../../api/types';
import { mockAccountOn } from '../../../test/accounts';
import {
  countAccountsToReconnect,
  formatAlertCount,
  formatProfileMeta,
  formatVersionLine,
} from './utils';

/** Thursday 3 December 2026, 8 h in Paris. */
const NOW = new Date('2026-12-03T07:00:00Z');

/**
 * Builds an account of the workspace.
 *
 * @param changes What differs from the Facebook page of the mocks.
 * @returns The account.
 */
function buildAccount(changes: Partial<AccountResponse>): AccountResponse {
  return { ...mockAccountOn('facebook'), expires_at: null, ...changes };
}

describe('countAccountsToReconnect', () => {
  it('counts the expired accounts and those whose token ends within a week', () => {
    const accounts = [
      buildAccount({}),
      buildAccount({ status: 'expired' }),
      buildAccount({ expires_at: '2026-12-08T09:00:00Z' }),
      buildAccount({ expires_at: '2027-01-30T09:00:00Z' }),
      buildAccount({ status: 'disconnected', expires_at: '2026-12-04T09:00:00Z' }),
    ];

    expect(countAccountsToReconnect({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toBe(2);
  });

  it.each([undefined, null, []])('counts none for the accounts %j', (accounts) => {
    expect(countAccountsToReconnect({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toBe(0);
  });
});

describe('formatAlertCount', () => {
  it.each([
    [1, '1 alerte'],
    [2, '2 alertes'],
    [12, '12 alertes'],
  ])('writes %d as « %s »', (count, label) => {
    expect(formatAlertCount(count)).toBe(label);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('writes nothing for %d', (count) => {
    expect(formatAlertCount(count)).toBeUndefined();
  });
});

describe('formatProfileMeta', () => {
  it.each<[string | undefined, Role | undefined, string | undefined]>([
    ['Maison Lumen', 'admin', 'Maison Lumen · Administrateur'],
    ['Maison Lumen', 'editor', 'Maison Lumen · Rédacteur'],
    [' Maison Lumen ', 'viewer', 'Maison Lumen · Lecteur'],
    ['Maison Lumen', undefined, 'Maison Lumen'],
    [undefined, 'admin', 'Administrateur'],
    ['  ', 'admin', 'Administrateur'],
    [undefined, undefined, undefined],
    ['', 'owner' as Role, undefined],
    ['', 'toString' as Role, undefined],
  ])('writes %j and %j as %j', (workspaceName, role, meta) => {
    expect(formatProfileMeta({ workspaceName, role })).toBe(meta);
  });
});

describe('formatVersionLine', () => {
  it.each([
    ['0.1.0', 'Fanal 0.1.0 · Démo technique'],
    [' 1.2.3 ', 'Fanal 1.2.3 · Démo technique'],
    ['', 'Fanal · Démo technique'],
    ['  ', 'Fanal · Démo technique'],
  ])('writes the version %j', (version, line) => {
    expect(formatVersionLine(version)).toBe(line);
  });
});
