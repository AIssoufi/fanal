import { describe, expect, it } from 'vitest';

import { MOCK_WORKSPACE_ID } from './constants';
import { removeMockAccountFromPosts } from './disconnection';
import { mockPostsState } from './state';
import type { MockPostSeed } from './types';
import { getCurrentMockPosts } from './utils';

/** Time of the disconnection: 3 December 2026, 09:00 in Paris. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** Ids of the seeds of the mocks that the tests read, by their place in the seeds. */
const IDS = {
  newYearDraft: '3f0a1b2c-0004-4d5e-9f60-718293a4b5c6',
  scheduled: '3f0a1b2c-0005-4d5e-9f60-718293a4b5c6',
  failedPublishedOnFacebook: '3f0a1b2c-0006-4d5e-9f60-718293a4b5c6',
  published: '3f0a1b2c-0007-4d5e-9f60-718293a4b5c6',
  inReview: '3f0a1b2c-0010-4d5e-9f60-718293a4b5c6',
  christmas: '3f0a1b2c-0012-4d5e-9f60-718293a4b5c6',
  lastWeekend: '3f0a1b2c-0013-4d5e-9f60-718293a4b5c6',
  holidays: '3f0a1b2c-0014-4d5e-9f60-718293a4b5c6',
  liveDraft: '3f0a1b2c-0002-4d5e-9f60-718293a4b5c6',
} as const;

/**
 * Reads a post of the mocks as it stands.
 *
 * @param id Id of the post.
 * @returns The post.
 */
function currentPost(id: string): MockPostSeed {
  const post = getCurrentMockPosts(mockPostsState).find((candidate) => candidate.id === id);
  if (!post) {
    throw new Error(`No post ${id}.`);
  }
  return post;
}

describe('removeMockAccountFromPosts', () => {
  it('changes the posts where the Facebook page is not published yet', () => {
    const changedIds = removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });

    expect(changedIds.toSorted()).toEqual(
      [
        IDS.newYearDraft,
        IDS.scheduled,
        IDS.inReview,
        IDS.christmas,
        IDS.lastWeekend,
        IDS.holidays,
      ].toSorted(),
    );
  });

  it('gives the scheduled posts back to the drafts, on their other accounts', () => {
    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });

    expect(currentPost(IDS.scheduled)).toMatchObject({
      status: 'draft',
      networks: ['x'],
      scheduledAt: '2026-12-05T09:00:00Z',
      changedAt: NOW,
    });
    const { targets } = currentPost(IDS.scheduled);
    expect(Object.keys(targets ?? {})).toEqual(['x']);
    expect(targets?.x).toMatchObject({ status: 'pending', attempts: 0 });
    expect(currentPost(IDS.holidays)).toMatchObject({
      status: 'draft',
      networks: ['linkedin', 'x'],
    });
  });

  it('keeps the status of a draft and of a post in review, without the account', () => {
    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });

    expect(currentPost(IDS.newYearDraft)).toMatchObject({
      status: 'draft',
      networks: ['linkedin', 'tiktok', 'x'],
    });
    expect(currentPost(IDS.newYearDraft).changedAt).toBeUndefined();
    expect(currentPost(IDS.inReview)).toMatchObject({
      status: 'pending_review',
      networks: ['linkedin', 'x'],
    });
  });

  it('keeps a post published on the account, with its targets', () => {
    const published = currentPost(IDS.published);
    const failed = currentPost(IDS.failedPublishedOnFacebook);

    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });

    expect(currentPost(IDS.published)).toBe(published);
    expect(currentPost(IDS.failedPublishedOnFacebook)).toBe(failed);
  });

  it('gives a failed post back to the drafts, its target published kept', () => {
    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'x',
      now: NOW,
    });

    const post = currentPost(IDS.failedPublishedOnFacebook);
    expect(post).toMatchObject({ status: 'draft', networks: ['facebook'] });
    expect(Object.keys(post.targets ?? {})).toEqual(['facebook']);
    expect(post.targets?.facebook).toMatchObject({ status: 'published', attempts: 1 });
  });

  it('takes the target of the account out of a draft that was tried once', () => {
    const tried = currentPost(IDS.failedPublishedOnFacebook);
    mockPostsState.savedPosts.set(tried.id, { ...tried, status: 'draft' });

    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'x',
      now: NOW,
    });

    const post = currentPost(IDS.failedPublishedOnFacebook);
    expect(post).toMatchObject({ status: 'draft', networks: ['facebook'] });
    expect(Object.keys(post.targets ?? {})).toEqual(['facebook']);
    expect(post.targets?.facebook).toBe(tried.targets?.facebook);
  });

  it('takes the account out of a post never tried, which has no targets', () => {
    removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'tiktok',
      now: NOW,
    });

    expect(currentPost(IDS.liveDraft)).toMatchObject({ status: 'draft', networks: ['youtube'] });
    expect(currentPost(IDS.liveDraft).targets).toBeUndefined();
  });

  it('changes nothing in another workspace', () => {
    const before = getCurrentMockPosts(mockPostsState);

    expect(
      removeMockAccountFromPosts({
        state: mockPostsState,
        workspaceId: 'autre-espace',
        network: 'facebook',
        now: NOW,
      }),
    ).toEqual([]);
    expect(getCurrentMockPosts(mockPostsState)).toEqual(before);
  });

  it('changes the posts of a workspace created during the session, and those alone', () => {
    const atelier: MockPostSeed = {
      ...currentPost(IDS.scheduled),
      id: 'programme-atelier',
      workspaceId: 'atelier-morel',
    };
    mockPostsState.savedPosts.set(atelier.id, atelier);

    const inLumen = removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });
    expect(inLumen).not.toContain(atelier.id);
    expect(currentPost(atelier.id)).toBe(atelier);

    const inAtelier = removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: 'atelier-morel',
      network: 'facebook',
      now: NOW,
    });
    expect(inAtelier).toEqual([atelier.id]);
    expect(currentPost(atelier.id)).toMatchObject({
      workspaceId: 'atelier-morel',
      status: 'draft',
    });
    expect(currentPost(atelier.id).networks).not.toContain('facebook');
  });

  it('leaves out the deleted posts', () => {
    mockPostsState.deletedIds.add(IDS.newYearDraft);

    const changedIds = removeMockAccountFromPosts({
      state: mockPostsState,
      workspaceId: MOCK_WORKSPACE_ID,
      network: 'facebook',
      now: NOW,
    });

    expect(changedIds).not.toContain(IDS.newYearDraft);
    expect(mockPostsState.savedPosts.has(IDS.newYearDraft)).toBe(false);
  });
});
