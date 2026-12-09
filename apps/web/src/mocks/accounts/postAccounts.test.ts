import { describe, expect, it } from 'vitest';

import type { Network } from '../../api/types';
import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_SOCIAL_ACCOUNTS } from './constants';
import { findMockNetworkAccount, listMockPostAccounts } from './postAccounts';
import { mockAccountsState, resetMockAccounts } from './state';
import type { MockAccountsState, MockSocialAccount } from './types';
import { connectMockAccount } from './utils';

/** Time of the connections of the tests, 5 December 2026 at 10:00 in Paris. */
const NOW = Date.parse('2026-12-05T09:00:00Z');

/** Id of a workspace created during the session, Atelier Morel. */
const ATELIER_ID = 'atelier-morel';

/**
 * Returns a state with the accounts of Maison Lumen, as the mocks start.
 *
 * @returns A new state.
 */
function freshState(): MockAccountsState {
  resetMockAccounts();
  return { accounts: [...mockAccountsState.accounts] };
}

/** Parameters of {@link connect}. */
interface ConnectParams {
  /** State that the connection changes. */
  state: MockAccountsState;
  /** Workspace of the account. */
  workspaceId: string;
  /** Network of the account. */
  network: Network;
}

/**
 * Connects an account through the Simulator, named after the workspace, as the accounts page does.
 *
 * @param params The state, the workspace and the network.
 * @returns The account connected.
 */
function connect({ state, workspaceId, network }: ConnectParams): MockSocialAccount {
  const workspaceName = workspaceId === ATELIER_ID ? 'Atelier Morel' : 'Maison Lumen';
  return connectMockAccount({ state, workspaceId, workspaceName, network, now: NOW });
}

/** Parameters of {@link disconnect}. */
interface DisconnectParams {
  /** State that holds the account. */
  state: MockAccountsState;
  /** Id of the account. */
  accountId: string;
}

/**
 * Marks an account as disconnected, as `DELETE /accounts/{account_id}` leaves it.
 *
 * @param params The state and the account.
 */
function disconnect({ state, accountId }: DisconnectParams): void {
  state.accounts = state.accounts.map((account) =>
    account.id === accountId ? { ...account, status: 'disconnected' as const } : account,
  );
}

describe('findMockNetworkAccount', () => {
  it('finds the account of Maison Lumen on a network', () => {
    const account = findMockNetworkAccount({
      state: freshState(),
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'x',
    });

    expect(account).toMatchObject({ id: MOCK_SOCIAL_ACCOUNTS.x, handle: '@maisonlumen' });
  });

  it('finds the account that the Simulator connected to a workspace created during the session', () => {
    const state = freshState();
    const facebook = connect({ state, workspaceId: ATELIER_ID, network: 'facebook' });

    expect(findMockNetworkAccount({ state, workspaceId: ATELIER_ID, network: 'facebook' })).toBe(
      facebook,
    );
    expect(facebook).toMatchObject({ display_name: 'Atelier Morel', handle: '@ateliermorel' });
  });

  it.each([
    ['a network without an account', ATELIER_ID, 'x'],
    ['a workspace without accounts', 'autre-espace', 'facebook'],
    ['an empty workspace id', '', 'facebook'],
  ] as const)('finds nothing for %s', (_case, workspaceId, network) => {
    const state = freshState();
    connect({ state, workspaceId: ATELIER_ID, network: 'facebook' });

    expect(findMockNetworkAccount({ state, workspaceId, network })).toBeUndefined();
  });

  it('still finds a disconnected account, which a post published on it shows', () => {
    const state = freshState();
    const facebook = connect({ state, workspaceId: ATELIER_ID, network: 'facebook' });
    disconnect({ state, accountId: facebook.id });

    expect(
      findMockNetworkAccount({ state, workspaceId: ATELIER_ID, network: 'facebook' }),
    ).toMatchObject({ id: facebook.id, status: 'disconnected' });
  });

  it('prefers a connected account to a disconnected one of the same network', () => {
    const state = freshState();
    disconnect({ state, accountId: MOCK_SOCIAL_ACCOUNTS.youtube });
    const second = connect({ state, workspaceId: MOCK_WORKSPACE_ID, network: 'youtube' });

    expect(
      findMockNetworkAccount({ state, workspaceId: MOCK_WORKSPACE_ID, network: 'youtube' }),
    ).toBe(second);
  });

  it('keeps the first account connected when a network has several, an expired one too', () => {
    const state = freshState();
    const tiktok = state.accounts.find(({ id }) => id === MOCK_SOCIAL_ACCOUNTS.tiktok);
    if (tiktok) {
      tiktok.status = 'expired';
    }
    connect({ state, workspaceId: MOCK_WORKSPACE_ID, network: 'tiktok' });

    expect(
      findMockNetworkAccount({ state, workspaceId: MOCK_WORKSPACE_ID, network: 'tiktok' }),
    ).toMatchObject({ id: MOCK_SOCIAL_ACCOUNTS.tiktok, status: 'expired' });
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
    disconnect({ state, accountId: MOCK_SOCIAL_ACCOUNTS.x });

    expect(
      listMockPostAccounts({ state, workspaceId: MOCK_WORKSPACE_ID, networks: ['x', 'tiktok'] }),
    ).toMatchObject([{ network: 'tiktok' }]);
    expect(listMockPostAccounts({ state, workspaceId: ATELIER_ID, networks: ['tiktok'] })).toEqual(
      [],
    );
    expect(listMockPostAccounts({ state, workspaceId: MOCK_WORKSPACE_ID, networks: [] })).toEqual(
      [],
    );
  });

  it('finds the accounts that the Simulator connected to a workspace created during the session', () => {
    const state = freshState();
    const facebook = connect({ state, workspaceId: ATELIER_ID, network: 'facebook' });
    const x = connect({ state, workspaceId: ATELIER_ID, network: 'x' });
    disconnect({ state, accountId: x.id });

    expect(
      listMockPostAccounts({
        state,
        workspaceId: ATELIER_ID,
        networks: ['facebook', 'linkedin', 'x'],
      }),
    ).toEqual([facebook]);
  });
});
