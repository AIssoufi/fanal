import { describe, expect, it } from 'vitest';

import type { PostStatus } from '../../../../../api/types';
import { MOCK_MEDIA_SEEDS } from '../../../../../mocks/media/constants';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import type { MockPostSeed } from '../../../../../mocks/posts/types';
import { toMockPost } from '../../../../../mocks/posts/utils';
import type { ComposeDraft } from '../../../store/types';
import { fitsNewPost, isDraftOfScreen, isEditablePost, toResumedPost } from './utils';

/** Draft of Camille, never saved. */
const NEW_DRAFT: ComposeDraft = {
  ownerId: 'camille',
  postId: null,
  body: 'Texte',
  thread: [],
  accountIds: [],
  mediaIds: [],
  mode: 'schedule',
  scheduledDate: '',
  scheduledTime: '09:00',
  repeat: false,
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
  /**
   * Gives a post of the mocks, as the API would.
   *
   * @param index Index of its seed.
   * @returns The post.
   */
  function mockPost(index: number) {
    const seed = MOCK_POST_SEEDS[index];
    if (!seed) {
      throw new Error('No seed.');
    }
    return toMockPost({ seed, now: Date.now() });
  }

  it('keeps the text and the accounts of the post', () => {
    const post = mockPost(3);

    expect(toResumedPost({ post, timeZone: 'Europe/Paris' })).toMatchObject({
      id: post.id,
      body: post.body,
      thread: [],
      accountIds: post.targets.map(({ account_id: accountId }) => accountId),
    });
  });

  it('keeps the media of the post, in their order', () => {
    const [lamp, oven] = MOCK_MEDIA_SEEDS;
    const seed = { ...MOCK_POST_SEEDS[3], mediaIds: [oven?.id ?? '', lamp?.id ?? ''] };
    const post = toMockPost({ seed: seed as MockPostSeed, now: Date.now() });

    expect(toResumedPost({ post, timeZone: 'Europe/Paris' }).mediaIds).toEqual([
      oven?.id,
      lamp?.id,
    ]);
    expect(toResumedPost({ post: mockPost(3), timeZone: 'Europe/Paris' }).mediaIds).toEqual([]);
  });

  it('keeps a copy of the thread of the post, in its order', () => {
    const post = mockPost(0);
    const resumed = toResumedPost({ post, timeZone: 'Europe/Paris' });

    expect(post.thread.length).toBeGreaterThan(1);
    expect(resumed.thread).toEqual(post.thread);
    expect(resumed.thread).not.toBe(post.thread);
  });

  it('puts the planned date on the clock of the user, with the repetition', () => {
    const post = {
      ...mockPost(3),
      scheduled_at: '2026-12-10T08:30:00Z',
      repeat_rule: 'daily' as const,
    };

    expect(toResumedPost({ post, timeZone: 'Europe/Paris' })).toMatchObject({
      scheduledDate: '2026-12-10',
      scheduledTime: '09:30',
      repeat: true,
    });
    expect(toResumedPost({ post, timeZone: 'America/Montreal' })).toMatchObject({
      scheduledDate: '2026-12-10',
      scheduledTime: '03:30',
    });
  });

  it('gives an empty day at the default time without a planned date', () => {
    const post = { ...mockPost(3), scheduled_at: null, repeat_rule: null };

    expect(toResumedPost({ post, timeZone: 'Europe/Paris' })).toMatchObject({
      scheduledDate: '',
      scheduledTime: '09:00',
      repeat: false,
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
