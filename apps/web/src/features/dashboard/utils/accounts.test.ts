import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../../api/types';
import { mockAccountOn } from '../../../test/accounts';
import {
  formatReconnectAlert,
  formatShortReconnectAlert,
  formatUpToDateLine,
  hasTikTokAccount,
  nameAccount,
  sortDashboardAccounts,
} from './accounts';

/** Thursday 3 December 2026, 08:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

/**
 * Builds an account of the workspace.
 *
 * @param changes What differs from the TikTok account of the mocks.
 * @returns The account.
 */
function account(changes: Partial<AccountResponse>): AccountResponse {
  return { ...mockAccountOn('tiktok'), ...changes };
}

describe('sortDashboardAccounts', () => {
  it('puts the accounts to reconnect apart and counts the others', () => {
    const expiring = account({ id: 'tiktok', expires_at: '2026-12-08T07:00:00Z' });
    const expired = account({ id: 'x', status: 'expired', expires_at: null });
    const accounts = [
      account({ id: 'facebook', expires_at: null }),
      expiring,
      account({ id: 'far', expires_at: '2026-12-11T07:00:00Z' }),
      expired,
      account({ id: 'gone', status: 'disconnected', expires_at: '2026-12-04T07:00:00Z' }),
    ];

    expect(sortDashboardAccounts({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toEqual({
      alerts: [
        { account: expiring, state: { kind: 'expiring', days: 5 } },
        { account: expired, state: { kind: 'expired' } },
      ],
      upToDate: 2,
    });
  });

  it.each([[undefined], [null], [[]]])('finds nothing in %j', (accounts) => {
    expect(sortDashboardAccounts({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toEqual({
      alerts: [],
      upToDate: 0,
    });
  });
});

describe('nameAccount', () => {
  it.each([
    [
      { network: 'tiktok', handle: '@lumen.atelier', display_name: 'Maison Lumen' },
      'TikTok lumen.atelier',
    ],
    [{ network: 'linkedin', handle: ' maison-lumen ', display_name: '' }, 'LinkedIn maison-lumen'],
    [{ network: 'facebook', handle: '', display_name: 'Maison Lumen' }, 'Facebook Maison Lumen'],
    [{ network: 'x', handle: '@', display_name: ' ' }, 'X'],
  ] as const)('names %j %j', (named, name) => {
    expect(nameAccount(named)).toBe(name);
  });
});

describe('formatReconnectAlert', () => {
  const tiktok = account({ handle: '@lumen.atelier' });

  it.each([
    [
      { kind: 'expiring', days: 5 },
      'La connexion au compte TikTok lumen.atelier expire dans 5 jours.',
    ],
    [{ kind: 'expiring', days: 1 }, 'La connexion au compte TikTok lumen.atelier expire demain.'],
    [
      { kind: 'expiring', days: 0 },
      'La connexion au compte TikTok lumen.atelier expire aujourd’hui.',
    ],
    [{ kind: 'expired' }, 'La connexion au compte TikTok lumen.atelier a expiré.'],
  ] as const)('writes %j as %s', (state, text) => {
    expect(formatReconnectAlert({ account: tiktok, state })).toBe(text);
  });
});

describe('formatUpToDateLine', () => {
  it.each([
    [4, true, '4 autres comptes connectés et à jour.'],
    [1, true, '1 autre compte connecté et à jour.'],
    [5, false, '5 comptes connectés et à jour.'],
    [1, false, '1 compte connecté et à jour.'],
    [0, false, 'Aucun compte connecté.'],
    [0, true, ''],
  ])('writes %d accounts up to date, alerts %s, as %j', (upToDate, hasAlerts, line) => {
    expect(formatUpToDateLine({ upToDate, hasAlerts })).toBe(line);
  });

  it.each([[Number.NaN], [-1], [2.5]])('reads %d as no account', (upToDate) => {
    expect(formatUpToDateLine({ upToDate, hasAlerts: false })).toBe('Aucun compte connecté.');
    expect(formatUpToDateLine({ upToDate, hasAlerts: true })).toBe('');
  });
});

describe('hasTikTokAccount', () => {
  it('finds a TikTok account still connected', () => {
    expect(hasTikTokAccount([mockAccountOn('facebook'), account({ status: 'connected' })])).toBe(
      true,
    );
  });

  it.each([
    ['an expired one', [account({ status: 'expired' })]],
    ['a disconnected one', [account({ status: 'disconnected' })]],
    ['other networks', [mockAccountOn('facebook'), mockAccountOn('x')]],
    ['no account', []],
    ['a missing list', undefined],
  ])('finds none with %s', (_case, accounts) => {
    expect(hasTikTokAccount(accounts)).toBe(false);
  });
});

describe('formatShortReconnectAlert', () => {
  const tiktok = account({ handle: '@lumen.atelier' });

  it.each([
    [{ kind: 'expiring', days: 5 }, 'TikTok : la connexion expire dans 5 jours.'],
    [{ kind: 'expiring', days: 0 }, 'TikTok : la connexion expire aujourd’hui.'],
    [{ kind: 'expired' }, 'TikTok : la connexion a expiré.'],
  ] as const)('writes %j as %s', (state, text) => {
    expect(formatShortReconnectAlert({ account: tiktok, state })).toBe(text);
  });
});
