import { describe, expect, it } from 'vitest';

import { connectAccount, listAccounts } from '../../api/accounts';
import {
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../test/session';
import { mockAuthState } from '../auth/state';
import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from './constants';
import { mockAccountsState } from './state';

describe('accountHandlers', () => {
  it('lists the five accounts of Maison Lumen of the Main mockup', async () => {
    openTestSession();

    const { items } = await listAccounts();

    expect(items).toEqual(MOCK_ACCOUNTS);
    expect(items.map(({ network, handle }) => `${network} ${handle}`)).toEqual([
      'facebook @maisonlumen',
      'linkedin Page entreprise',
      'youtube @lumenatelier',
      'tiktok @lumen.atelier',
      'x @maisonlumen',
    ]);
  });

  it('lists no account for another workspace', async () => {
    openTestSession();
    const [account] = mockAuthState.accounts;
    if (account) {
      account.workspace = { ...account.workspace, id: 'autre-espace' };
    }

    await expect(listAccounts()).resolves.toEqual({ items: [] });
  });

  it('answers 401 without a session', async () => {
    await expect(listAccounts()).rejects.toMatchObject({ status: 401 });
  });

  it('connects the account of the Simulator and answers the accounts page of the app', async () => {
    openTestSession();

    const { authorize_url: url } = await connectAccount('youtube');

    const page = new URL(url);
    expect(page.origin).toBe(window.location.origin);
    expect(page.pathname).toBe('/comptes');
    const id = page.searchParams.get('connecte');
    const { items } = await listAccounts();
    expect(items).toHaveLength(MOCK_ACCOUNTS.length + 1);
    expect(items.at(-1)).toEqual({
      id,
      network: 'youtube',
      display_name: 'Maison Lumen',
      handle: '@maisonlumen',
      status: 'connected',
      published_this_month: 0,
      scheduled: 0,
    });
  });

  it('renews an account of the same handle rather than adding one', async () => {
    openTestSession();

    const { authorize_url: url } = await connectAccount('linkedin');

    expect(new URL(url).searchParams.get('connecte')).toBe(MOCK_SOCIAL_ACCOUNTS.linkedin);
    await expect(listAccounts()).resolves.toEqual({ items: MOCK_ACCOUNTS });
  });

  it.each([
    ['a viewer', openViewerTestSession],
    ['an editor', openReviewedEditorTestSession],
  ])('refuses %s with role-not-allowed, and connects nothing', async (_role, openSession) => {
    await openSession();

    await expect(connectAccount('youtube')).rejects.toMatchObject({
      status: 403,
      problem: { type: 'https://fanal.issoufi.fr/problems/role-not-allowed' },
    });
    expect(mockAccountsState.accounts).toHaveLength(MOCK_ACCOUNTS.length);
  });

  it('refuses an unknown network', async () => {
    openTestSession();

    await expect(connectAccount('myspace' as never)).rejects.toMatchObject({ status: 422 });
  });

  it('answers 401 to a connection without a session', async () => {
    await expect(connectAccount('facebook')).rejects.toMatchObject({ status: 401 });
  });
});
