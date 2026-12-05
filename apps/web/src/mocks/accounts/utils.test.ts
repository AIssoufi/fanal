import { describe, expect, it } from 'vitest';

import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_ACCOUNT_SETTINGS, MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from './constants';
import { mockAccountsState, resetMockAccounts } from './state';
import type { MockAccountsState } from './types';
import {
  connectMockAccount,
  listMockPostAccounts,
  reconnectMockAccount,
  simulatedHandle,
  toAccountResponse,
} from './utils';

/** Name of the demo workspace, which the Simulator gives to its accounts. */
const WORKSPACE_NAME = 'Maison Lumen';

/** Time of the connections of the tests, 5 December 2026 at 10:00 in Paris. */
const NOW = Date.parse('2026-12-05T09:00:00Z');

/** End of a token granted at {@link NOW}, 60 days later. */
const TOKEN_END = '2027-02-03T09:00:00.000Z';

/**
 * Returns a state with the accounts of Maison Lumen, as the mocks start.
 *
 * @returns A new state.
 */
function freshState(): MockAccountsState {
  resetMockAccounts();
  return { accounts: [...mockAccountsState.accounts] };
}

describe('simulatedHandle', () => {
  it.each([
    ['facebook', 'Maison Lumen', '@maisonlumen'],
    ['x', 'Éclat d’Été', '@eclatdete'],
    ['youtube', 'Atelier n°7', '@ateliern7'],
    ['tiktok', 'ÇA VA', '@cava'],
    ['linkedin', 'Maison Lumen', 'Page entreprise'],
    ['linkedin', '', 'Page entreprise'],
  ])('makes the handle of %s for %j', (network, name, handle) => {
    expect(simulatedHandle({ network: network as never, name })).toBe(handle);
  });

  it.each(['', '   ', '!!!', '—'])(
    'falls back on @fanal without letters nor digits (%j)',
    (name) => {
      expect(simulatedHandle({ network: 'facebook', name })).toBe('@fanal');
    },
  );
});

describe('connectMockAccount', () => {
  it('renews the account of the same network and handle, and connects it again', () => {
    const state = freshState();
    const facebook = state.accounts.find(({ network }) => network === 'facebook');
    if (facebook) {
      facebook.status = 'expired';
    }

    const account = connectMockAccount({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      workspaceName: WORKSPACE_NAME,
      network: 'facebook',
      now: NOW,
    });

    expect(account).toBe(facebook);
    expect(account).toMatchObject({
      status: 'connected',
      expires_at: TOKEN_END,
      handle: '@maisonlumen',
      published_this_month: 12,
    });
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length);
  });

  it('adds an account when the handle differs, without activity yet', () => {
    const state = freshState();

    const account = connectMockAccount({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      workspaceName: WORKSPACE_NAME,
      network: 'youtube',
      now: NOW,
    });

    expect(account).toMatchObject({
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'youtube',
      display_name: 'Maison Lumen',
      handle: '@maisonlumen',
      status: 'connected',
      expires_at: TOKEN_END,
      published_this_month: 0,
      scheduled: 0,
    });
    expect(account.id).toMatch(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/u);
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length + 1);
    expect(state.accounts.at(-1)).toBe(account);
  });

  it('keeps the accounts of the workspaces apart', () => {
    const state = freshState();

    const account = connectMockAccount({
      state,
      workspaceId: 'autre-espace',
      workspaceName: WORKSPACE_NAME,
      network: 'facebook',
      now: NOW,
    });

    expect(account.workspaceId).toBe('autre-espace');
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length + 1);
    expect(state.accounts.filter(({ network }) => network === 'facebook')).toHaveLength(2);
  });

  it('keeps the name in Fanal and the settings of the account it renews', () => {
    const state = freshState();

    const account = connectMockAccount({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      workspaceName: 'MAISON LUMEN',
      network: 'facebook',
      now: NOW,
    });

    expect(account).toMatchObject({
      display_name: 'Maison Lumen',
      handle: '@maisonlumen',
      settings: MOCK_ACCOUNT_SETTINGS.facebook,
    });
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length);
  });
});

describe('reconnectMockAccount', () => {
  it('renews the token of an account for 60 days, keeping the rest', () => {
    const state = freshState();
    const tiktok = state.accounts.find(({ network }) => network === 'tiktok');
    if (tiktok) {
      tiktok.status = 'expired';
    }

    const account = reconnectMockAccount({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      accountId: MOCK_SOCIAL_ACCOUNTS.tiktok,
      now: NOW,
    });

    expect(account).toBe(tiktok);
    expect(account).toMatchObject({
      status: 'connected',
      expires_at: TOKEN_END,
      display_name: 'lumen.atelier',
      handle: '@lumen.atelier',
      published_this_month: 5,
      scheduled: 1,
    });
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length);
  });

  it.each([
    ['an unknown account', MOCK_WORKSPACE_ID, '7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60'],
    ['an account of another workspace', 'autre-espace', MOCK_SOCIAL_ACCOUNTS.tiktok],
    ['an empty id', MOCK_WORKSPACE_ID, ''],
  ])('renews nothing for %s', (_case, workspaceId, accountId) => {
    const state = freshState();

    expect(reconnectMockAccount({ state, workspaceId, accountId, now: NOW })).toBeUndefined();
    expect(state.accounts.map(toAccountResponse)).toEqual(MOCK_ACCOUNTS);
  });
});

describe('toAccountResponse', () => {
  it('leaves out the workspace', () => {
    const [first] = MOCK_ACCOUNTS;
    if (!first) {
      throw new Error('The mocks have no account.');
    }

    expect(toAccountResponse({ ...first, workspaceId: MOCK_WORKSPACE_ID })).toEqual(first);
  });
});

describe('listMockPostAccounts', () => {
  it('finds the account of each network of a post, in its order', () => {
    const accounts = listMockPostAccounts({
      state: freshState(),
      workspaceId: MOCK_WORKSPACE_ID,
      networks: ['x', 'facebook'],
    });

    expect(accounts.map(({ id }) => id)).toEqual([
      MOCK_SOCIAL_ACCOUNTS.x,
      MOCK_SOCIAL_ACCOUNTS.facebook,
    ]);
  });

  it('leaves out a disconnected account and those of another workspace', () => {
    const state = freshState();
    state.accounts = state.accounts.map((account) =>
      account.network === 'x' ? { ...account, status: 'disconnected' as const } : account,
    );

    expect(
      listMockPostAccounts({ state, workspaceId: MOCK_WORKSPACE_ID, networks: ['x', 'tiktok'] }),
    ).toMatchObject([{ network: 'tiktok' }]);
    expect(
      listMockPostAccounts({ state, workspaceId: 'atelier-morel', networks: ['tiktok'] }),
    ).toEqual([]);
    expect(listMockPostAccounts({ state, workspaceId: MOCK_WORKSPACE_ID, networks: [] })).toEqual(
      [],
    );
  });
});
