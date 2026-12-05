import { describe, expect, it } from 'vitest';

import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_SOCIAL_ACCOUNTS } from './constants';
import { disconnectMockAccount } from './disconnection';
import { mockAccountsState } from './state';

describe('disconnectMockAccount', () => {
  it('forgets the token and the scheduled posts, and keeps the name and the settings', () => {
    const account = disconnectMockAccount({
      state: mockAccountsState,
      workspaceId: MOCK_WORKSPACE_ID,
      accountId: MOCK_SOCIAL_ACCOUNTS.facebook,
    });

    expect(account).toMatchObject({
      id: MOCK_SOCIAL_ACCOUNTS.facebook,
      status: 'disconnected',
      expires_at: null,
      scheduled: 0,
      published_this_month: 12,
      display_name: 'Maison Lumen',
      settings: { slots: ['09:30', '12:00', '18:00'], requires_review: true },
    });
  });

  it('forgets the end of the token of an account that expires', () => {
    const account = disconnectMockAccount({
      state: mockAccountsState,
      workspaceId: MOCK_WORKSPACE_ID,
      accountId: MOCK_SOCIAL_ACCOUNTS.tiktok,
    });

    expect(account).toMatchObject({ status: 'disconnected', expires_at: null });
  });

  it('finds no account disconnected already', () => {
    const params = {
      state: mockAccountsState,
      workspaceId: MOCK_WORKSPACE_ID,
      accountId: MOCK_SOCIAL_ACCOUNTS.x,
    };
    disconnectMockAccount(params);

    expect(disconnectMockAccount(params)).toBeUndefined();
  });

  it.each([
    ['an unknown account', MOCK_WORKSPACE_ID, '7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60'],
    ['an account of another workspace', 'autre-espace', MOCK_SOCIAL_ACCOUNTS.tiktok],
    ['an empty id', MOCK_WORKSPACE_ID, ''],
  ])('finds no %s, and changes nothing', (_case, workspaceId, accountId) => {
    const before = structuredClone(mockAccountsState.accounts);

    expect(
      disconnectMockAccount({ state: mockAccountsState, workspaceId, accountId }),
    ).toBeUndefined();
    expect(mockAccountsState.accounts).toEqual(before);
  });
});
