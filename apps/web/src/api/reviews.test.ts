import { afterEach, describe, expect, it, vi } from 'vitest';

import { HUGO, MOCK_POST_SEEDS } from '../mocks/posts/constants';
import {
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
  TEST_REVIEWED_EDITOR_NAME,
} from '../test/session';
import { ApiError } from './ApiError';
import { getPost, publishPostNow, schedulePost, updatePost } from './posts';
import { getProblemCode } from './problems';
import { getPostHistory, postHistoryQueryOptions, submitPost } from './reviews';

/** Time of the tests, before the planned dates of the drafts of the mocks. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of the draft "Live depuis l’atelier", planned on 17 December at 17 h 30 in Paris. */
const LIVE_ID = MOCK_POST_SEEDS.filter(({ status }) => status === 'draft')[1]?.id ?? '';

/** Id of "Nouvelles suspensions", which Hugo Martin submitted. */
const PENDING_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review')?.id ?? '';

/** Id of a scheduled post of the mocks. */
const SCHEDULED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled')?.id ?? '';

/**
 * Reads the problem code of a refused request.
 *
 * @param request Request to the API, expected to fail.
 * @returns The code of its problem, or `undefined` when it did not fail with one.
 */
async function problemOf(request: Promise<unknown>): Promise<string | undefined> {
  const error = await request.catch((caught: unknown) => caught);
  return error instanceof ApiError ? getProblemCode(error) : undefined;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('submitPost', () => {
  it('submits a draft of an editor whose posts go through a review', async () => {
    await openReviewedEditorTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    const post = await submitPost(LIVE_ID);

    expect(post).toMatchObject({ status: 'pending_review', scheduled_at: '2026-12-17T16:30:00Z' });
    await expect(getPost(LIVE_ID)).resolves.toMatchObject({ status: 'pending_review' });
    const { items } = await getPostHistory(LIVE_ID);
    expect(items[0]).toMatchObject({
      kind: 'submitted',
      member: { name: TEST_REVIEWED_EDITOR_NAME },
      at: NOW.toISOString(),
      comment: null,
    });
  });

  it('refuses to schedule or publish now the post of that editor', async () => {
    await openReviewedEditorTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    expect(await problemOf(schedulePost(LIVE_ID))).toBe('review-required');
    expect(await problemOf(publishPostNow(LIVE_ID))).toBe('review-required');
    await expect(getPost(LIVE_ID)).resolves.toMatchObject({ status: 'draft' });
  });

  it('answers 422 with each missing value, the date included', async () => {
    await openReviewedEditorTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    await updatePost({ postId: LIVE_ID, changes: { body: ' ', scheduled_at: null } });

    const error = await submitPost(LIVE_ID).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422 });
    expect(error instanceof ApiError ? error.problem?.errors : undefined).toEqual([
      { field: 'body', code: 'no_text' },
      { field: 'scheduled_at', code: 'no_date' },
    ]);
  });

  it('refuses a member who needs no review, a post out of the drafts, an unknown one', async () => {
    openTestSession();

    expect(await problemOf(submitPost(LIVE_ID))).toBe('review-not-required');
    await openReviewedEditorTestSession();
    expect(await problemOf(submitPost(SCHEDULED_ID))).toBe('post-not-submittable');
    expect(await problemOf(submitPost(PENDING_ID))).toBe('post-not-submittable');
    expect(await problemOf(submitPost('inconnu'))).toBe('post-not-found');
  });

  it('refuses a viewer', async () => {
    await openViewerTestSession();

    expect(await problemOf(submitPost(LIVE_ID))).toBe('role-not-allowed');
  });
});

describe('getPostHistory', () => {
  it('tells who submitted a post that waits, then who wrote it', async () => {
    openTestSession();

    const { items } = await getPostHistory(PENDING_ID);

    expect(items.map(({ kind, member }) => [kind, member?.name])).toEqual([
      ['submitted', HUGO.name],
      ['created', HUGO.name],
    ]);
    expect(items.every(({ comment }) => comment === null)).toBe(true);
  });

  it('tells only the writing of a draft, to a viewer too', async () => {
    await openViewerTestSession();

    const { items } = await getPostHistory(LIVE_ID);

    expect(items.map(({ kind }) => kind)).toEqual(['created']);
  });

  it('answers 404 for an unknown post', async () => {
    openTestSession();

    expect(await problemOf(getPostHistory('inconnu'))).toBe('post-not-found');
  });
});

describe('postHistoryQueryOptions', () => {
  it('reads the history under the key of the posts', () => {
    expect(postHistoryQueryOptions('post-1').queryKey).toEqual(['posts', 'history', 'post-1']);
  });
});
