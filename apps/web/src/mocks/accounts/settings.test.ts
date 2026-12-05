import { describe, expect, it } from 'vitest';

import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_SOCIAL_ACCOUNTS } from './constants';
import { findAccountUpdateIssues, updateMockAccount } from './settings';
import { mockAccountsState, resetMockAccounts } from './state';

describe('findAccountUpdateIssues', () => {
  it('takes a body that leaves every field out or null', () => {
    expect(findAccountUpdateIssues({})).toEqual([]);
    expect(
      findAccountUpdateIssues({
        display_name: null,
        slots: null,
        signature: null,
        requires_review: null,
      }),
    ).toEqual([]);
  });

  it('takes the values of the mockup, and the bounds of the API', () => {
    const slots = Array.from(
      { length: 12 },
      (_, hour) => `${String(hour + 8).padStart(2, '0')}:00`,
    );

    expect(
      findAccountUpdateIssues({
        display_name: 'a'.repeat(120),
        slots,
        signature: 'a'.repeat(200),
        requires_review: false,
      }),
    ).toEqual([]);
  });

  it.each([undefined, null, 'texte', 3, ['a']])(
    'takes a body that is not an object: %j',
    (body) => {
      expect(findAccountUpdateIssues(body)).toEqual([]);
    },
  );

  it('refuses each value against its rule', () => {
    expect(
      findAccountUpdateIssues({
        display_name: 'a'.repeat(121),
        slots: ['09:30', 930, '24:00'],
        signature: 'a'.repeat(201),
        requires_review: 'oui',
      }),
    ).toEqual([
      { field: 'display_name', code: 'string_too_long' },
      { field: 'signature', code: 'string_too_long' },
      { field: 'slots.1', code: 'string_type' },
      { field: 'slots.2', code: 'string_pattern_mismatch' },
      { field: 'requires_review', code: 'bool_type' },
    ]);
  });

  it('refuses values of another type', () => {
    expect(findAccountUpdateIssues({ display_name: 3, slots: '09:30', signature: [] })).toEqual([
      { field: 'display_name', code: 'string_type' },
      { field: 'signature', code: 'string_type' },
      { field: 'slots', code: 'list_type' },
    ]);
  });

  it('refuses a blank name and more than 12 slots', () => {
    const slots = Array.from(
      { length: 13 },
      (_, hour) => `${String(hour + 8).padStart(2, '0')}:00`,
    );

    expect(findAccountUpdateIssues({ display_name: '', slots })).toEqual([
      { field: 'display_name', code: 'string_too_short' },
      { field: 'slots', code: 'too_long' },
    ]);
  });
});

describe('updateMockAccount', () => {
  it('changes only the fields given', () => {
    resetMockAccounts();

    const account = updateMockAccount({
      state: mockAccountsState,
      workspaceId: MOCK_WORKSPACE_ID,
      accountId: MOCK_SOCIAL_ACCOUNTS.facebook,
      body: { requires_review: false, slots: null },
    });

    expect(account).toMatchObject({
      display_name: 'Maison Lumen',
      settings: {
        slots: ['09:30', '12:00', '18:00'],
        signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
        requires_review: false,
      },
    });
  });

  it('finds no account of another workspace, unknown or disconnected', () => {
    resetMockAccounts();
    const [first] = mockAccountsState.accounts;
    if (first) {
      first.status = 'disconnected';
    }

    for (const [workspaceId, accountId] of [
      ['autre-espace', MOCK_SOCIAL_ACCOUNTS.x],
      [MOCK_WORKSPACE_ID, 'inconnu'],
      [MOCK_WORKSPACE_ID, MOCK_SOCIAL_ACCOUNTS.facebook],
    ] as const) {
      const body = { display_name: 'Pris' };
      expect(
        updateMockAccount({ state: mockAccountsState, workspaceId, accountId, body }),
      ).toBeUndefined();
    }
    expect(mockAccountsState.accounts.map(({ display_name: name }) => name)).not.toContain('Pris');
  });
});
