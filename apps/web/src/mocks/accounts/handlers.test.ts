import { describe, expect, it } from 'vitest';

import { listAccounts } from '../../api/accounts';
import { openTestSession } from '../../test/session';
import { mockAuthState } from '../auth/state';
import { MOCK_ACCOUNTS } from './constants';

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
});
