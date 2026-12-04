import { describe, expect, it } from 'vitest';

import type { PostStatus } from '../../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { toMockPost } from '../../../../../mocks/posts/utils';
import type { ComposeDraft } from '../../../store/types';
import { fitsNewPost, isDraftOfScreen, isEditablePost, toResumedPost } from './utils';

/** Draft of Camille, never saved. */
const NEW_DRAFT: ComposeDraft = {
  ownerId: 'camille',
  postId: null,
  body: 'Texte',
  accountIds: [],
  revision: 1,
  savedRevision: 0,
};

/** Draft of Camille about the post `post-1`. */
const SAVED_DRAFT: ComposeDraft = { ...NEW_DRAFT, postId: 'post-1' };

describe('isDraftOfScreen', () => {
  it('shows a draft of the user on a new post, saved or not', () => {
    expect(isDraftOfScreen({ draft: NEW_DRAFT, ownerId: 'camille', postId: undefined })).toBe(true);
    expect(isDraftOfScreen({ draft: SAVED_DRAFT, ownerId: 'camille', postId: undefined })).toBe(
      true,
    );
  });

  it('shows a draft on the address of its post only', () => {
    expect(isDraftOfScreen({ draft: SAVED_DRAFT, ownerId: 'camille', postId: 'post-1' })).toBe(
      true,
    );
    expect(isDraftOfScreen({ draft: SAVED_DRAFT, ownerId: 'camille', postId: 'post-2' })).toBe(
      false,
    );
    expect(isDraftOfScreen({ draft: NEW_DRAFT, ownerId: 'camille', postId: 'post-1' })).toBe(false);
  });

  it('hides the draft of another user, or without a session or a draft', () => {
    expect(isDraftOfScreen({ draft: NEW_DRAFT, ownerId: 'hugo', postId: undefined })).toBe(false);
    expect(isDraftOfScreen({ draft: NEW_DRAFT, ownerId: undefined, postId: undefined })).toBe(
      false,
    );
    expect(isDraftOfScreen({ draft: null, ownerId: 'camille', postId: undefined })).toBe(false);
  });
});

describe('fitsNewPost', () => {
  it('goes on with an unsaved draft of the user only', () => {
    expect(fitsNewPost({ draft: NEW_DRAFT, ownerId: 'camille' })).toBe(true);
    expect(fitsNewPost({ draft: SAVED_DRAFT, ownerId: 'camille' })).toBe(false);
    expect(fitsNewPost({ draft: NEW_DRAFT, ownerId: 'hugo' })).toBe(false);
    expect(fitsNewPost({ draft: null, ownerId: 'camille' })).toBe(false);
  });
});

describe('toResumedPost', () => {
  it('keeps the text and the accounts of the post', () => {
    const seed = MOCK_POST_SEEDS[3];
    if (!seed) {
      throw new Error('No seed.');
    }
    const post = toMockPost({ seed, now: Date.now() });

    expect(toResumedPost(post)).toEqual({
      id: seed.id,
      body: seed.body,
      accountIds: post.targets.map(({ account_id: accountId }) => accountId),
    });
  });
});

describe('isEditablePost', () => {
  it.each<[PostStatus, boolean]>([
    ['draft', true],
    ['changes_requested', true],
    ['pending_review', false],
    ['scheduled', false],
    ['published', false],
    ['failed', false],
  ])('tells whether a %s post may change', (status, editable) => {
    expect(isEditablePost({ status })).toBe(editable);
  });

  it('lets the draft change before the post arrives', () => {
    expect(isEditablePost(undefined)).toBe(true);
  });
});
