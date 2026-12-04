import { describe, expect, it } from 'vitest';

import { listHashtags } from '../../api/hashtags';
import { openTestSession } from '../../test/session';
import { mockAuthState } from '../auth/state';
import { MOCK_HASHTAGS } from './constants';

describe('hashtagHandlers', () => {
  it('lists the hashtags of the Main mockup up to the limit', async () => {
    openTestSession();

    await expect(listHashtags(20)).resolves.toEqual({ items: MOCK_HASHTAGS });
    await expect(listHashtags(2)).resolves.toEqual({
      items: [
        { tag: '#artisanat', uses: 24 },
        { tag: '#luminaire', uses: 19 },
      ],
    });
  });

  it('lists no hashtag for another workspace', async () => {
    openTestSession();
    const [account] = mockAuthState.accounts;
    if (account) {
      account.workspace = { ...account.workspace, id: 'autre-espace' };
    }

    await expect(listHashtags(6)).resolves.toEqual({ items: [] });
  });

  it('refuses a limit out of range', async () => {
    openTestSession();

    await expect(listHashtags(0)).rejects.toMatchObject({ status: 422 });
  });

  it('answers 401 without a session', async () => {
    await expect(listHashtags(6)).rejects.toMatchObject({ status: 401 });
  });
});
