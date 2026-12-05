import { describe, expect, it } from 'vitest';

import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_ACCOUNTS } from './constants';
import { mockAccountsState, resetMockAccounts } from './state';
import type { MockAccountsState } from './types';
import { connectMockAccount, simulatedHandle, toAccountResponse } from './utils';

/** Name of the demo workspace, which the Simulator gives to its accounts. */
const WORKSPACE_NAME = 'Maison Lumen';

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
    });

    expect(account).toBe(facebook);
    expect(account).toMatchObject({
      status: 'connected',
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
    });

    expect(account).toMatchObject({
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'youtube',
      display_name: 'Maison Lumen',
      handle: '@maisonlumen',
      status: 'connected',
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
    });

    expect(account.workspaceId).toBe('autre-espace');
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length + 1);
    expect(state.accounts.filter(({ network }) => network === 'facebook')).toHaveLength(2);
  });

  it('takes the name of the workspace on a renewal', () => {
    const state = freshState();

    const account = connectMockAccount({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      workspaceName: 'MAISON LUMEN',
      network: 'facebook',
    });

    expect(account).toMatchObject({ display_name: 'MAISON LUMEN', handle: '@maisonlumen' });
    expect(state.accounts).toHaveLength(MOCK_ACCOUNTS.length);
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
