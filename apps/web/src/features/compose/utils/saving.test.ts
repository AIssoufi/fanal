import { describe, expect, it } from 'vitest';

import { getPost } from '../../../api/posts';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { openTestSession } from '../../../test/session';
import type { ComposeDraft } from '../store/types';
import { hasUnsavedChanges, saveDraft } from './saving';

/** Draft of the tests, never saved. */
const NEW_DRAFT: ComposeDraft = {
  ownerId: 'camille',
  postId: null,
  body: 'Nos suspensions arrivent jeudi.',
  accountIds: [MOCK_SOCIAL_ACCOUNTS.x],
  revision: 1,
  savedRevision: 0,
};

/** Id of the draft "Live depuis l’atelier" of the mocks. */
const LIVE_ID = MOCK_POST_SEEDS[1]?.id ?? '';

describe('saveDraft', () => {
  it('writes a new draft on its first saving', async () => {
    openTestSession();

    const post = await saveDraft(NEW_DRAFT);

    expect(post).toMatchObject({ status: 'draft', body: NEW_DRAFT.body, title: null });
    expect(post.targets.map(({ network }) => network)).toEqual(['x']);
  });

  it('changes the text and the accounts of a saved draft, and keeps its title', async () => {
    openTestSession();

    await saveDraft({ postId: LIVE_ID, body: 'Repris.', accountIds: [] });

    await expect(getPost(LIVE_ID)).resolves.toMatchObject({
      title: 'Live depuis l’atelier',
      body: 'Repris.',
      targets: [],
    });
  });

  it('throws the refusal of the API', async () => {
    openTestSession();

    await expect(saveDraft({ ...NEW_DRAFT, postId: 'parti' })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('hasUnsavedChanges', () => {
  it('needs a saving for a draft never saved, even untouched', () => {
    expect(hasUnsavedChanges({ ...NEW_DRAFT, revision: 0 })).toBe(true);
  });

  it('needs a saving while changes wait', () => {
    expect(
      hasUnsavedChanges({ ...NEW_DRAFT, postId: 'post-1', revision: 3, savedRevision: 2 }),
    ).toBe(true);
  });

  it('needs none once the last change is saved, or without a draft', () => {
    expect(
      hasUnsavedChanges({ ...NEW_DRAFT, postId: 'post-1', revision: 2, savedRevision: 2 }),
    ).toBe(false);
    expect(hasUnsavedChanges(null)).toBe(false);
  });
});
