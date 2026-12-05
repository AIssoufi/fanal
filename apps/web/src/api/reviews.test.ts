import { afterEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_COMMENT_MAX_LENGTH } from '../constants/reviews';
import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { HUGO, MOCK_POST_SEEDS } from '../mocks/posts/constants';
import {
  openEditorTestSession,
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
  TEST_REVIEWED_EDITOR_NAME,
} from '../test/session';
import { ApiError } from './ApiError';
import { getPost, publishPostNow, schedulePost, updatePost } from './posts';
import { getProblemCode } from './problems';
import {
  approvePost,
  cancelPostDecision,
  getPostHistory,
  pendingPostsQueryOptions,
  postHistoryQueryOptions,
  requestPostChanges,
  submitPost,
} from './reviews';

/** Time of the tests, before the planned dates of the drafts of the mocks. */
const NOW = new Date('2026-12-04T09:00:00Z');

/** Id of the draft "Live depuis l’atelier", planned on 17 December at 17 h 30 in Paris. */
const LIVE_ID = MOCK_POST_SEEDS.filter(({ status }) => status === 'draft')[1]?.id ?? '';

/** Id of the draft "Bonne année 2027", on the Facebook page that asks a review of the editors. */
const NEW_YEAR_ID = MOCK_POST_SEEDS.find(({ title }) => title === 'Bonne année 2027')?.id ?? '';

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

  it('submits, never sends out, a post on an account that asks a review', async () => {
    await openEditorTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    expect(await problemOf(schedulePost(NEW_YEAR_ID))).toBe('review-required');
    expect(await problemOf(publishPostNow(NEW_YEAR_ID))).toBe('review-required');
    await expect(submitPost(NEW_YEAR_ID)).resolves.toMatchObject({ status: 'pending_review' });
  });

  it('lets that editor schedule a post on accounts that ask none, not submit it', async () => {
    await openEditorTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    expect(await problemOf(submitPost(LIVE_ID))).toBe('review-not-required');
    await expect(schedulePost(LIVE_ID)).resolves.toMatchObject({ status: 'scheduled' });
  });

  it('refuses the submission of an admin on an account that asks a review', async () => {
    openTestSession();

    expect(await problemOf(submitPost(NEW_YEAR_ID))).toBe('review-not-required');
  });
});

describe('approvePost', () => {
  it('schedules a submitted post at its planned date, and keeps the comment trimmed', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    const post = await approvePost({ postId: PENDING_ID, comment: ' Parfait, merci.\n' });

    expect(post).toMatchObject({ status: 'scheduled', scheduled_at: '2026-12-10T08:30:00Z' });
    const { items } = await getPostHistory(PENDING_ID);
    expect(items.map(({ kind, member, comment }) => [kind, member?.name, comment])).toEqual([
      ['approved', DEMO_ACCOUNT.name, 'Parfait, merci.'],
      ['submitted', HUGO.name, null],
      ['created', HUGO.name, null],
    ]);
    expect(items[0]?.at).toBe(NOW.toISOString());
  });

  it.each([[undefined], [''], ['  ']])('approves without a comment for %j', async (comment) => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    await approvePost({ postId: PENDING_ID, comment });

    const { items } = await getPostHistory(PENDING_ID);
    expect(items[0]).toMatchObject({ kind: 'approved', comment: null });
  });

  it('refuses a post whose planned date passed meanwhile, which keeps waiting', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T09:00:00Z') });
    openTestSession();

    const error = await approvePost({ postId: PENDING_ID }).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422 });
    expect(error instanceof ApiError ? error.problem?.errors : undefined).toEqual([
      { field: 'scheduled_at', code: 'past_date' },
    ]);
    await expect(getPost(PENDING_ID)).resolves.toMatchObject({ status: 'pending_review' });
  });

  it('refuses a comment too long', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    const comment = 'x'.repeat(REVIEW_COMMENT_MAX_LENGTH + 1);

    expect(await problemOf(approvePost({ postId: PENDING_ID, comment }))).toBe('invalid-request');
  });

  it('refuses a member who is not an admin, a post that waits for none, an unknown one', async () => {
    await openReviewedEditorTestSession();
    expect(await problemOf(approvePost({ postId: PENDING_ID }))).toBe('role-not-allowed');
    await openViewerTestSession();
    expect(await problemOf(approvePost({ postId: PENDING_ID }))).toBe('role-not-allowed');

    openTestSession();
    expect(await problemOf(approvePost({ postId: SCHEDULED_ID }))).toBe('post-not-pending-review');
    expect(await problemOf(approvePost({ postId: LIVE_ID }))).toBe('post-not-pending-review');
    expect(await problemOf(approvePost({ postId: 'inconnu' }))).toBe('post-not-found');
  });
});

describe('requestPostChanges', () => {
  it('sends a submitted post back to the drafts with the comment', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });

    const post = await requestPostChanges({ postId: PENDING_ID, comment: ' Ajoutez le prix. ' });

    expect(post).toMatchObject({
      status: 'changes_requested',
      scheduled_at: '2026-12-10T08:30:00Z',
    });
    const { items } = await getPostHistory(PENDING_ID);
    expect(items[0]).toMatchObject({
      kind: 'changes_requested',
      member: { name: DEMO_ACCOUNT.name },
      at: NOW.toISOString(),
      comment: 'Ajoutez le prix.',
    });
  });

  it.each([[undefined], [''], [' \n ']])('refuses the blank comment %j', async (comment) => {
    openTestSession();

    const error = await requestPostChanges({ postId: PENDING_ID, comment }).catch(
      (caught: unknown) => caught,
    );

    expect(error instanceof ApiError ? error.problem?.errors : undefined).toEqual([
      { field: 'comment', code: 'blank_comment' },
    ]);
    await expect(getPost(PENDING_ID)).resolves.toMatchObject({ status: 'pending_review' });
  });

  it('refuses a member who is not an admin and a post decided already', async () => {
    const comment = 'Ajoutez le prix.';
    await openReviewedEditorTestSession();
    expect(await problemOf(requestPostChanges({ postId: PENDING_ID, comment }))).toBe(
      'role-not-allowed',
    );

    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    await approvePost({ postId: PENDING_ID });
    expect(await problemOf(requestPostChanges({ postId: PENDING_ID, comment }))).toBe(
      'post-not-pending-review',
    );
  });
});

describe('cancelPostDecision', () => {
  it('puts an approved post back among those to review, its decision out of the history', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    await approvePost({ postId: PENDING_ID });
    await expect(getPostHistory(PENDING_ID)).resolves.toMatchObject({ can_cancel_decision: true });

    const post = await cancelPostDecision(PENDING_ID);

    expect(post).toMatchObject({ status: 'pending_review', scheduled_at: '2026-12-10T08:30:00Z' });
    const history = await getPostHistory(PENDING_ID);
    expect(history.items.map(({ kind }) => kind)).toEqual(['submitted', 'created']);
    expect(history.can_cancel_decision).toBe(false);
  });

  it('cancels a request of changes', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    await requestPostChanges({ postId: PENDING_ID, comment: 'Ajoutez le prix.' });

    await expect(cancelPostDecision(PENDING_ID)).resolves.toMatchObject({
      status: 'pending_review',
    });
  });

  it('refuses a post never decided, an approval past its date, an unknown post', async () => {
    openTestSession();
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    expect(await problemOf(cancelPostDecision(PENDING_ID))).toBe('decision-not-cancellable');
    await approvePost({ postId: PENDING_ID });
    vi.setSystemTime(new Date('2026-12-11T09:00:00Z'));
    openTestSession();

    expect(await problemOf(cancelPostDecision(PENDING_ID))).toBe('decision-not-cancellable');
    expect(await problemOf(cancelPostDecision('inconnu'))).toBe('post-not-found');
    await expect(getPost(PENDING_ID)).resolves.toMatchObject({ status: 'scheduled' });
  });

  it('refuses a member who is not an admin', async () => {
    await openViewerTestSession();

    expect(await problemOf(cancelPostDecision(PENDING_ID))).toBe('role-not-allowed');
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

describe('pendingPostsQueryOptions', () => {
  it('lists the posts that wait for a review, the soonest planned first', async () => {
    openTestSession();
    const options = pendingPostsQueryOptions();

    expect(options.queryKey).toEqual([
      'posts',
      { statuses: ['pending_review'], sort: 'scheduled' },
    ]);
    const list = await options.queryFn?.({} as never);
    expect(list?.items.map(({ title }) => title)).toEqual([
      'Nouvelles suspensions',
      'Montage d’une suspension',
    ]);
  });
});
