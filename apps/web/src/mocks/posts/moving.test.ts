import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../auth/constants';
import { MOCK_POST_SEEDS } from './constants';
import { findMockMoveRefusal, moveMockPost, readMockMove } from './moving';
import type { MockPostSeed } from './types';

/** Time of the requests of the tests: 3 December 2026, 08:00 UTC. */
const NOW = Date.UTC(2026, 11, 3, 8);

/** New date of the moves of the tests. */
const NEW_DATE = '2026-12-06T11:00:00.000Z';

/** Workspace of an admin. */
const ADMIN = { ...DEMO_ACCOUNT.workspace, role: 'admin', requires_review: false } as const;

/**
 * Gives the first post of the mocks in a status.
 *
 * @param status The status.
 * @returns The post.
 */
function seedOf(status: MockPostSeed['status']): MockPostSeed {
  const seed = MOCK_POST_SEEDS.find((post) => post.status === status && post.scheduledAt !== null);
  if (!seed) {
    throw new Error(`No ${status} post.`);
  }
  return seed;
}

/**
 * Gives the move of a post seen at its current date.
 *
 * @param post The post.
 * @returns The move to {@link NEW_DATE}.
 */
function moveOf(post: MockPostSeed) {
  return { scheduledAt: NEW_DATE, seenAt: Date.parse(post.scheduledAt ?? '') };
}

describe('readMockMove', () => {
  it('reads both dates, in any offset', () => {
    const body = { scheduled_at: '2026-12-06T12:00:00+01:00', seen_scheduled_at: NEW_DATE };

    expect(readMockMove(body)).toEqual({
      move: { scheduledAt: NEW_DATE, seenAt: Date.parse(NEW_DATE) },
    });
  });

  it('reads a post seen without a date', () => {
    expect(readMockMove({ scheduled_at: NEW_DATE, seen_scheduled_at: null }).move?.seenAt).toBe(
      null,
    );
  });

  it.each([
    [undefined, 'scheduled_at'],
    [null, 'scheduled_at'],
    ['text', 'scheduled_at'],
    [{}, 'scheduled_at'],
    [{ scheduled_at: 'demain', seen_scheduled_at: null }, 'scheduled_at'],
    [{ scheduled_at: NEW_DATE }, 'seen_scheduled_at'],
    [{ scheduled_at: NEW_DATE, seen_scheduled_at: 12 }, 'seen_scheduled_at'],
  ])('refuses the body %j', (body, field) => {
    expect(readMockMove(body).issues).toEqual([{ field, code: 'datetime_parsing' }]);
  });
});

describe('findMockMoveRefusal', () => {
  it('lets an admin move a scheduled post', () => {
    const post = seedOf('scheduled');

    expect(
      findMockMoveRefusal({ post, move: moveOf(post), now: NOW, caller: ADMIN }),
    ).toBeUndefined();
  });

  it.each([
    ['published', 'post-already-sent'],
    ['failed', 'post-move-failed-post'],
  ] as const)('refuses a %s post', (status, code) => {
    const post = seedOf(status);

    const refusal = findMockMoveRefusal({ post, move: moveOf(post), now: NOW, caller: ADMIN });

    expect(refusal?.problem.code).toBe(code);
  });

  it('refuses a post being sent, its date reached', () => {
    const post = seedOf('scheduled');
    const now = Date.parse(post.scheduledAt ?? '');

    const refusal = findMockMoveRefusal({ post, move: moveOf(post), now, caller: ADMIN });

    expect(refusal?.problem.code).toBe('post-already-sent');
  });

  it.each([
    ['viewer', false, 'scheduled', 'role-not-allowed'],
    ['editor', false, 'pending_review', 'post-move-admin-only'],
    ['editor', true, 'scheduled', 'post-move-review-required'],
  ] as const)('refuses the %s (review: %s) on a %s post', (role, isReviewed, status, code) => {
    const post = seedOf(status);
    const caller = { ...ADMIN, role, requires_review: isReviewed };

    const refusal = findMockMoveRefusal({ post, move: moveOf(post), now: NOW, caller });

    expect(refusal?.problem.code).toBe(code);
  });

  it('refuses a post changed since it was seen, before a past date', () => {
    const post = seedOf('scheduled');
    const move = { scheduledAt: '2026-12-01T08:00:00Z', seenAt: null };

    const refusal = findMockMoveRefusal({ post, move, now: NOW, caller: ADMIN });

    expect(refusal?.problem.code).toBe('post-changed');
  });

  it('refuses a date that is not ahead, the current time included', () => {
    const post = seedOf('scheduled');
    const move = { ...moveOf(post), scheduledAt: new Date(NOW).toISOString() };

    expect(findMockMoveRefusal({ post, move, now: NOW, caller: ADMIN })?.errors).toEqual([
      { field: 'scheduled_at', code: 'past_date' },
    ]);
  });
});

describe('moveMockPost', () => {
  it('changes the date alone, dated from the request', () => {
    const post = { ...seedOf('pending_review'), repeatRule: 'daily' as const };

    expect(moveMockPost({ post, scheduledAt: NEW_DATE, now: NOW })).toMatchObject({
      id: post.id,
      status: 'pending_review',
      repeatRule: 'daily',
      scheduledAt: NEW_DATE,
      changedAt: NOW,
    });
  });
});
