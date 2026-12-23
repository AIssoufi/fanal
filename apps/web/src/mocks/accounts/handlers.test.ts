import { describe, expect, it } from 'vitest';

import {
  connectAccount,
  disconnectAccount,
  listAccounts,
  reconnectAccount,
  updateAccount,
} from '../../api/accounts';
import { listPosts } from '../../api/posts';
import type { PostResponse } from '../../api/types';
import { MS_PER_DAY } from '../../constants/dates';
import {
  openDemoAdminTestSession,
  openDemoTestSession,
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../test/session';
import { MOCK_DEMO_LOCKS } from '../auth/constants';
import { mockAuthState } from '../auth/state';
import { mockPostsState } from '../posts/state';
import { MOCK_ACCOUNTS, MOCK_NO_SETTINGS, MOCK_SOCIAL_ACCOUNTS } from './constants';
import { mockAccountsState } from './state';

/** Type of the problem of an account that the workspace does not have. */
const ACCOUNT_NOT_FOUND = 'https://fanal.issoufi.fr/problems/account-not-found';

/**
 * Tells whether a post goes out on the Facebook page of Maison Lumen.
 *
 * @param post Post as the API answers it.
 * @returns Whether one of its targets is the page.
 */
function isOnFacebook(post: PostResponse): boolean {
  return post.targets.some(
    ({ account_id: accountId }) => accountId === MOCK_SOCIAL_ACCOUNTS.facebook,
  );
}

/** Days that a token of the Simulator lasts. */
const TOKEN_LIFETIME_DAYS = 60;

/**
 * Tells whether the end of a token comes 60 days after a time, within the length of the test.
 *
 * @param params The end, as the mocks answer it, and the time before the request.
 * @returns Whether the token lasts 60 days from the request.
 */
function lastsSixtyDays({ end, before }: { end: string | null | undefined; before: number }) {
  const lifetime = Date.parse(end ?? '') - before;
  const expected = TOKEN_LIFETIME_DAYS * MS_PER_DAY;
  return lifetime >= expected && lifetime < expected + MS_PER_DAY;
}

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
    const before = Date.now();

    const { authorize_url: url } = await connectAccount('youtube');

    const page = new URL(url);
    expect(page.origin).toBe(window.location.origin);
    expect(page.pathname).toBe('/comptes');
    const id = page.searchParams.get('connecte');
    const { items } = await listAccounts();
    expect(items).toHaveLength(MOCK_ACCOUNTS.length + 1);
    const added = items.at(-1);
    expect(added).toEqual({
      id,
      network: 'youtube',
      display_name: 'Maison Lumen',
      handle: '@maisonlumen',
      status: 'connected',
      expires_at: expect.any(String) as unknown,
      published_this_month: 0,
      scheduled: 0,
      settings: MOCK_NO_SETTINGS,
    });
    expect(lastsSixtyDays({ end: added?.expires_at, before })).toBe(true);
  });

  it('renews an account of the same handle rather than adding one', async () => {
    openTestSession();

    const { authorize_url: url } = await connectAccount('linkedin');

    expect(new URL(url).searchParams.get('connecte')).toBe(MOCK_SOCIAL_ACCOUNTS.linkedin);
    const { items } = await listAccounts();
    expect(items.map(({ id }) => id)).toEqual(MOCK_ACCOUNTS.map(({ id }) => id));
    expect(items.find(({ network }) => network === 'linkedin')?.expires_at).not.toBeNull();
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

  it('reconnects an account of the workspace and answers the accounts page of the app', async () => {
    openTestSession();
    const before = Date.now();

    const { authorize_url: url } = await reconnectAccount(MOCK_SOCIAL_ACCOUNTS.tiktok);

    const page = new URL(url);
    expect(page.origin).toBe(window.location.origin);
    expect(page.pathname).toBe('/comptes');
    expect(page.searchParams.get('reconnecte')).toBe(MOCK_SOCIAL_ACCOUNTS.tiktok);
    const { items } = await listAccounts();
    expect(items).toHaveLength(MOCK_ACCOUNTS.length);
    const tiktok = items.find(({ id }) => id === MOCK_SOCIAL_ACCOUNTS.tiktok);
    expect(tiktok).toMatchObject({ status: 'connected', handle: '@lumen.atelier', scheduled: 1 });
    expect(lastsSixtyDays({ end: tiktok?.expires_at, before })).toBe(true);
  });

  it('answers account-not-found for an unknown account', async () => {
    openTestSession();

    await expect(reconnectAccount('7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60')).rejects.toMatchObject({
      status: 404,
      problem: { type: 'https://fanal.issoufi.fr/problems/account-not-found' },
    });
  });

  it('refuses an id that is not one, as the API', async () => {
    openTestSession();

    await expect(reconnectAccount('abc')).rejects.toMatchObject({ status: 422 });
  });

  it('answers account-not-found for an account of another workspace', async () => {
    openTestSession();
    const [account] = mockAuthState.accounts;
    if (account) {
      account.workspace = { ...account.workspace, id: 'autre-espace' };
    }

    await expect(reconnectAccount(MOCK_SOCIAL_ACCOUNTS.tiktok)).rejects.toMatchObject({
      status: 404,
    });
  });

  it.each([
    ['a viewer', openViewerTestSession],
    ['an editor', openReviewedEditorTestSession],
  ])('refuses a reconnection by %s, and renews nothing', async (_role, openSession) => {
    await openSession();

    await expect(reconnectAccount(MOCK_SOCIAL_ACCOUNTS.tiktok)).rejects.toMatchObject({
      status: 403,
      problem: { type: 'https://fanal.issoufi.fr/problems/role-not-allowed' },
    });
    expect(mockAccountsState.accounts.find(({ network }) => network === 'tiktok')).toMatchObject({
      expires_at: '2026-12-08T07:00:00Z',
    });
  });

  it('answers 401 to a reconnection without a session', async () => {
    await expect(reconnectAccount(MOCK_SOCIAL_ACCOUNTS.tiktok)).rejects.toMatchObject({
      status: 401,
    });
  });

  it('changes the name in Fanal and the settings of an account, as the API answers them', async () => {
    openTestSession();

    const account = await updateAccount({
      accountId: MOCK_SOCIAL_ACCOUNTS.linkedin,
      changes: {
        display_name: '  Lumen Pro ',
        slots: ['18:00', '08:30', '18:00'],
        signature: ' À bientôt \n',
        requires_review: true,
      },
    });

    const expected = {
      display_name: 'Lumen Pro',
      settings: { slots: ['08:30', '18:00'], signature: 'À bientôt', requires_review: true },
    };
    expect(account).toMatchObject({ id: MOCK_SOCIAL_ACCOUNTS.linkedin, ...expected });
    const { items } = await listAccounts();
    expect(items.find(({ id }) => id === MOCK_SOCIAL_ACCOUNTS.linkedin)).toMatchObject(expected);
  });

  it('keeps what a change leaves out or sends null', async () => {
    openTestSession();
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');

    const account = await updateAccount({
      accountId: MOCK_SOCIAL_ACCOUNTS.facebook,
      changes: { slots: null, signature: null },
    });

    expect(account).toEqual(facebook);
  });

  it('refuses the values that the API refuses, and changes nothing', async () => {
    openTestSession();

    await expect(
      updateAccount({
        accountId: MOCK_SOCIAL_ACCOUNTS.facebook,
        changes: { display_name: '  ', slots: ['9:30'], signature: 'a'.repeat(201) },
      }),
    ).rejects.toMatchObject({
      status: 422,
      problem: {
        errors: [
          { field: 'display_name', code: 'blank_name' },
          { field: 'signature', code: 'string_too_long' },
          { field: 'slots.0', code: 'string_pattern_mismatch' },
        ],
      },
    });
    expect(mockAccountsState.accounts[0]?.display_name).toBe('Maison Lumen');
  });

  it('answers 404 for an unknown account, and 422 for an id that is not one', async () => {
    openTestSession();

    await expect(
      updateAccount({ accountId: '7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60', changes: {} }),
    ).rejects.toMatchObject({
      status: 404,
      problem: { type: 'https://fanal.issoufi.fr/problems/account-not-found' },
    });
    await expect(updateAccount({ accountId: 'abc', changes: {} })).rejects.toMatchObject({
      status: 422,
    });
  });

  it.each([
    ['a viewer', openViewerTestSession],
    ['an editor', openReviewedEditorTestSession],
  ])('refuses a change by %s, and changes nothing', async (_role, openSession) => {
    await openSession();

    await expect(
      updateAccount({ accountId: MOCK_SOCIAL_ACCOUNTS.x, changes: { display_name: 'Pris' } }),
    ).rejects.toMatchObject({
      status: 403,
      problem: { type: 'https://fanal.issoufi.fr/problems/role-not-allowed' },
    });
    expect(mockAccountsState.accounts.find(({ network }) => network === 'x')?.display_name).toBe(
      'Maison Lumen',
    );
  });

  it('answers 401 to a change without a session', async () => {
    await expect(
      updateAccount({ accountId: MOCK_SOCIAL_ACCOUNTS.x, changes: {} }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('disconnects an account, which leaves the list and the routes on one account', async () => {
    openTestSession();

    await expect(disconnectAccount(MOCK_SOCIAL_ACCOUNTS.facebook)).resolves.toBeUndefined();

    const { items } = await listAccounts();
    expect(items.map(({ network }) => network)).toEqual(['linkedin', 'youtube', 'tiktok', 'x']);
    const notFound = { status: 404, problem: { type: ACCOUNT_NOT_FOUND } };
    await expect(disconnectAccount(MOCK_SOCIAL_ACCOUNTS.facebook)).rejects.toMatchObject(notFound);
    await expect(reconnectAccount(MOCK_SOCIAL_ACCOUNTS.facebook)).rejects.toMatchObject(notFound);
    await expect(
      updateAccount({ accountId: MOCK_SOCIAL_ACCOUNTS.facebook, changes: {} }),
    ).rejects.toMatchObject(notFound);
  });

  it('gives the scheduled posts of the account back to the drafts', async () => {
    openTestSession();
    const before = await listPosts({ statuses: ['scheduled'] });

    await disconnectAccount(MOCK_SOCIAL_ACCOUNTS.facebook);

    const after = await listPosts({ statuses: ['scheduled'] });
    const drafts = await listPosts({ statuses: ['draft'] });
    const onFacebook = before.items.filter(isOnFacebook);
    expect(onFacebook).toHaveLength(4);
    expect(after.items).toHaveLength(before.items.length - 4);
    expect(after.items.some(isOnFacebook)).toBe(false);
    expect(drafts.items.filter(({ id }) => onFacebook.some((post) => post.id === id))).toHaveLength(
      4,
    );
    expect(drafts.items.some(isOnFacebook)).toBe(false);
  });

  it('connects the same page again, with its name in Fanal and its settings', async () => {
    openTestSession();
    await disconnectAccount(MOCK_SOCIAL_ACCOUNTS.facebook);

    await connectAccount('facebook');

    const { items } = await listAccounts();
    expect(items.find(({ network }) => network === 'facebook')).toMatchObject({
      id: MOCK_SOCIAL_ACCOUNTS.facebook,
      status: 'connected',
      scheduled: 0,
      settings: { slots: ['09:30', '12:00', '18:00'] },
    });
  });

  it('answers a disconnection 404 for an unknown account, and 422 for a wrong id', async () => {
    openTestSession();

    await expect(disconnectAccount('7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60')).rejects.toMatchObject({
      status: 404,
      problem: { type: ACCOUNT_NOT_FOUND },
    });
    await expect(disconnectAccount('abc')).rejects.toMatchObject({ status: 422 });
  });

  it.each([
    ['a viewer', openViewerTestSession],
    ['an editor', openReviewedEditorTestSession],
  ])('refuses a disconnection by %s, and disconnects nothing', async (_role, openSession) => {
    await openSession();

    await expect(disconnectAccount(MOCK_SOCIAL_ACCOUNTS.x)).rejects.toMatchObject({
      status: 403,
      problem: { type: 'https://fanal.issoufi.fr/problems/role-not-allowed' },
    });
    expect(mockAccountsState.accounts.find(({ network }) => network === 'x')?.status).toBe(
      'connected',
    );
    expect(mockPostsState.savedPosts.size).toBe(0);
  });

  it.each([
    ['an editor', openDemoTestSession],
    ['an admin', openDemoAdminTestSession],
  ])('refuses every change of the shared demo account, as %s', async (_role, openSession) => {
    await openSession();
    const accounts = structuredClone(mockAccountsState.accounts);
    const accountId = MOCK_SOCIAL_ACCOUNTS.facebook;
    const calls = [
      () => connectAccount('youtube'),
      () => reconnectAccount(accountId),
      () => updateAccount({ accountId, changes: { display_name: 'Une autre page' } }),
      () => disconnectAccount(accountId),
    ];

    for (const call of calls) {
      await expect(call()).rejects.toMatchObject({
        status: 403,
        problem: { detail: MOCK_DEMO_LOCKS.networks },
      });
    }

    expect(mockAccountsState.accounts).toEqual(accounts);
    expect(mockPostsState.savedPosts.size).toBe(0);
  });

  it('answers 401 to a disconnection without a session', async () => {
    await expect(disconnectAccount(MOCK_SOCIAL_ACCOUNTS.x)).rejects.toMatchObject({
      status: 401,
    });
  });
});
