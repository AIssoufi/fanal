import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import {
  formatAccountLabel,
  formatSelectedLabel,
  getChosenAccounts,
  getNetworksOf,
} from './accounts';

describe('formatSelectedLabel', () => {
  it.each([
    [0, 'Aucun compte sélectionné'],
    [1, '1 compte sélectionné'],
    [2, '2 comptes sélectionnés'],
    [12, '12 comptes sélectionnés'],
  ])('says %i accounts as the mockup does', (count, label) => {
    expect(formatSelectedLabel(count)).toBe(label);
  });

  it.each([[-1], [1.5], [Number.NaN]])('reads a count that is not one (%s) as none', (count) => {
    expect(formatSelectedLabel(count)).toBe('Aucun compte sélectionné');
  });
});

describe('getChosenAccounts', () => {
  it('keeps the accounts of the post in the order of the workspace', () => {
    const accountIds = [MOCK_SOCIAL_ACCOUNTS.x, MOCK_SOCIAL_ACCOUNTS.facebook];

    expect(
      getChosenAccounts({ accounts: MOCK_ACCOUNTS, accountIds }).map(({ network }) => network),
    ).toEqual(['facebook', 'x']);
  });

  it('leaves out an id that is no account of the workspace', () => {
    expect(getChosenAccounts({ accounts: MOCK_ACCOUNTS, accountIds: ['parti'] })).toEqual([]);
    expect(getChosenAccounts({ accounts: [], accountIds: [MOCK_SOCIAL_ACCOUNTS.x] })).toEqual([]);
  });
});

describe('getNetworksOf', () => {
  it('gives each network once, in the order of the design system', () => {
    const accounts = [
      { network: 'x' as const },
      { network: 'tiktok' as const },
      { network: 'x' as const },
    ];

    expect(getNetworksOf(accounts)).toEqual(['tiktok', 'x']);
  });

  it('gives no network for no account', () => {
    expect(getNetworksOf([])).toEqual([]);
  });
});

describe('formatAccountLabel', () => {
  const account = { display_name: 'Maison Lumen', handle: '@maisonlumen' };

  it('names an account of X by its handle, as the Published mockup does', () => {
    expect(formatAccountLabel({ ...account, network: 'x' })).toBe('X · @maisonlumen');
  });

  it.each([
    ['facebook', 'Facebook · Maison Lumen'],
    ['linkedin', 'LinkedIn · Maison Lumen'],
    ['youtube', 'YouTube · Maison Lumen'],
    ['tiktok', 'TikTok · Maison Lumen'],
  ] as const)('names an account of %s by its name', (network, expected) => {
    expect(formatAccountLabel({ ...account, network })).toBe(expected);
  });

  it('keeps an empty name as it is', () => {
    expect(formatAccountLabel({ network: 'x', display_name: '', handle: '' })).toBe('X · ');
  });
});
