import { describe, expect, it } from 'vitest';

import type { PostEventResponse, SessionResponse } from '../../api/types';
import { MOCK_ACCOUNTS } from '../accounts/constants';
import type { MockAccountsState } from '../accounts/types';
import { DEMO_ACCOUNT } from '../auth/constants';
import { HUGO, MOCK_POST_SEEDS, MOCK_WORKSPACE_ID } from '../posts/constants';
import type { MockPostSeed } from '../posts/types';
import type { MockReviewsState } from './types';
import { REVIEW_COMMENT_MAX_LENGTH } from '../../constants/reviews';
import type { MockAccount } from '../auth/types';
import {
  addMockEvent,
  canMockCancelDecision,
  cancelMockDecision,
  getMockSeedEvents,
  listMockEvents,
  listMockHistory,
  mockPostNeedsReview,
  readMockReviewComment,
} from './utils';

/** Time of the requests of the tests: Friday 4 December 2026, 10:00 in Paris. */
const NOW = Date.parse('2026-12-04T09:00:00Z');

/** One day, in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** "Nouvelles suspensions", which Hugo Martin submitted a day before the requests. */
const PENDING = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review');

/** A draft of the mocks, never submitted. */
const DRAFT = MOCK_POST_SEEDS.find(({ status }) => status === 'draft');

/** Request of changes of Camille Roux. */
const REQUEST: PostEventResponse = {
  kind: 'changes_requested',
  member: { id: 'camille', name: 'Camille Roux' },
  at: '2026-12-04T09:00:00Z',
  comment: 'Ajoutez le prix.',
};

/**
 * Gives a seed of the mocks found by its status, or fails the test.
 *
 * @param seed Seed that the mocks should hold.
 * @returns The seed.
 */
function required(seed: MockPostSeed | undefined): MockPostSeed {
  if (!seed) {
    throw new Error('The mocks lack a post of the tests.');
  }
  return seed;
}

/**
 * Builds an empty state of the reviews.
 *
 * @returns The state, without events.
 */
function emptyState(): MockReviewsState {
  return { events: new Map() };
}

/** Camille Roux, admin of Maison Lumen, who decides in the tests. */
const CAMILLE: MockAccount = { ...DEMO_ACCOUNT, workspace: { ...DEMO_ACCOUNT.workspace } };

/** Approval of Camille Roux, at the time of the requests. */
const APPROVAL: PostEventResponse = {
  kind: 'approved',
  member: { id: CAMILLE.id, name: CAMILLE.name },
  at: new Date(NOW).toISOString(),
  comment: null,
};

/** Parameters of {@link decidedPost}. */
interface DecidedPostParams {
  /** State of the reviews that receives the decision. */
  state: MockReviewsState;
  /** Decision taken at the time of the requests. */
  event: PostEventResponse;
  /** Status that the decision gave the post. */
  status: MockPostSeed['status'];
}

/**
 * Gives "Nouvelles suspensions" once decided at the time of the requests, its decision added
 * after its submission.
 *
 * @param params The state, the decision and the status that it gave.
 * @returns The post, changed at the time of the decision.
 */
function decidedPost({ state, event, status }: DecidedPostParams): MockPostSeed {
  const seed = required(PENDING);
  addMockEvent({ state, seed, now: NOW, event });
  return { ...seed, status, changedAt: NOW };
}

describe('getMockSeedEvents', () => {
  it('has a post that waits submitted by its author at its last change', () => {
    expect(getMockSeedEvents({ seed: required(PENDING), now: NOW })).toEqual([
      {
        kind: 'submitted',
        member: { id: HUGO.id, name: HUGO.name },
        at: new Date(NOW - DAY_MS).toISOString(),
        comment: null,
      },
    ]);
  });

  it('prefers the time of a change saved by a request', () => {
    const seed = { ...required(PENDING), changedAt: NOW - 1000 };

    expect(getMockSeedEvents({ seed, now: NOW })[0]?.at).toBe(new Date(NOW - 1000).toISOString());
  });

  it.each(['draft', 'changes_requested', 'scheduled', 'published', 'failed'] as const)(
    'gives no event to a post %s',
    (status) => {
      expect(getMockSeedEvents({ seed: { ...required(DRAFT), status }, now: NOW })).toEqual([]);
    },
  );
});

describe('listMockHistory', () => {
  it('lists the latest event first, down to the writing of the draft', () => {
    const state = emptyState();
    const seed = required(PENDING);
    addMockEvent({ state, seed, now: NOW, event: REQUEST });

    const { items } = listMockHistory({ state, seed, now: NOW });

    expect(items.map(({ kind }) => kind)).toEqual(['changes_requested', 'submitted', 'created']);
    expect(items[2]).toEqual({
      kind: 'created',
      member: { id: HUGO.id, name: HUGO.name },
      at: new Date(NOW - DAY_MS).toISOString(),
      comment: null,
    });
  });

  it('tells the admin who decided that they may cancel their decision, and no one else', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'scheduled' });

    const own = listMockHistory({ state, seed, now: NOW, caller: CAMILLE });
    const other = listMockHistory({ state, seed, now: NOW, caller: { ...CAMILLE, id: 'paul' } });

    expect(own.can_cancel_decision).toBe(true);
    expect(other.can_cancel_decision).toBe(false);
  });

  it('dates the writing of a post at its creation when it has one', () => {
    const seed = { ...required(DRAFT), createdAt: NOW - 3 * DAY_MS };

    const { items } = listMockHistory({ state: emptyState(), seed, now: NOW });

    expect(items).toHaveLength(1);
    expect(items[0]?.at).toBe(new Date(NOW - 3 * DAY_MS).toISOString());
  });

  it('keeps the events of a post to itself', () => {
    const state = emptyState();
    addMockEvent({ state, seed: required(DRAFT), now: NOW, event: REQUEST });

    expect(listMockEvents({ state, seed: required(PENDING), now: NOW })).toHaveLength(1);
    expect(listMockEvents({ state, seed: required(PENDING), now: NOW })[0]?.kind).toBe('submitted');
  });

  it('does not change the events kept when it reverses them', () => {
    const state = emptyState();
    const seed = required(DRAFT);
    addMockEvent({ state, seed, now: NOW, event: { ...REQUEST, kind: 'submitted' } });
    addMockEvent({ state, seed, now: NOW, event: REQUEST });

    listMockHistory({ state, seed, now: NOW });

    expect(state.events.get(seed.id)?.map(({ kind }) => kind)).toEqual([
      'submitted',
      'changes_requested',
    ]);
  });
});

describe('canMockCancelDecision', () => {
  it('lets the admin who decided cancel an approval before its date', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'scheduled' });

    expect(canMockCancelDecision({ state, seed, now: NOW, caller: CAMILLE })).toBe(true);
  });

  it('lets them cancel a request of changes until the post moves', () => {
    const state = emptyState();
    const seed = decidedPost({
      state,
      event: { ...REQUEST, member: APPROVAL.member },
      status: 'changes_requested',
    });

    expect(canMockCancelDecision({ state, seed, now: NOW, caller: CAMILLE })).toBe(true);
    const changed = { ...seed, changedAt: NOW + 1000 };
    expect(canMockCancelDecision({ state, seed: changed, now: NOW, caller: CAMILLE })).toBe(false);
  });

  it('refuses another admin, a member who is not an admin, and no caller', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'scheduled' });
    const paul = { ...CAMILLE, id: 'paul' };
    const editor = { ...CAMILLE, workspace: { ...CAMILLE.workspace, role: 'editor' as const } };

    expect(canMockCancelDecision({ state, seed, now: NOW, caller: paul })).toBe(false);
    expect(canMockCancelDecision({ state, seed, now: NOW, caller: editor })).toBe(false);
    expect(canMockCancelDecision({ state, seed, now: NOW })).toBe(false);
  });

  it('refuses an approval whose date passed, or a post without a date', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'scheduled' });
    const passed = Date.parse(seed.scheduledAt ?? '');
    const undated = { ...seed, scheduledAt: null };

    expect(canMockCancelDecision({ state, seed, now: passed, caller: CAMILLE })).toBe(false);
    expect(canMockCancelDecision({ state, seed: undated, now: NOW, caller: CAMILLE })).toBe(false);
  });

  it('refuses a post in another status than the one the decision gave', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'published' });

    expect(canMockCancelDecision({ state, seed, now: NOW, caller: CAMILLE })).toBe(false);
  });

  it('refuses a post never decided, or whose decider left', () => {
    const state = emptyState();
    const pending = required(PENDING);
    const orphan = decidedPost({
      state,
      event: { ...APPROVAL, member: null },
      status: 'scheduled',
    });

    expect(canMockCancelDecision({ state, seed: pending, now: NOW, caller: CAMILLE })).toBe(false);
    expect(canMockCancelDecision({ state, seed: orphan, now: NOW, caller: CAMILLE })).toBe(false);
  });
});

describe('cancelMockDecision', () => {
  it('drops the decision from the history and puts the post back among those to review', () => {
    const state = emptyState();
    const seed = decidedPost({ state, event: APPROVAL, status: 'scheduled' });
    const later = NOW + 60_000;

    const pending = cancelMockDecision({ state, seed, now: later });

    expect(pending).toMatchObject({
      status: 'pending_review',
      scheduledAt: seed.scheduledAt,
      changedAt: later,
    });
    const { items, can_cancel_decision } = listMockHistory({
      state,
      seed: pending,
      now: later,
      caller: CAMILLE,
    });
    expect(items.map(({ kind }) => kind)).toEqual(['submitted', 'created']);
    expect(can_cancel_decision).toBe(false);
  });
});

describe('readMockReviewComment', () => {
  it.each([
    [' Parfait, merci.\n', 'Parfait, merci.'],
    ['x'.repeat(REVIEW_COMMENT_MAX_LENGTH), 'x'.repeat(REVIEW_COMMENT_MAX_LENGTH)],
    ['é'.repeat(REVIEW_COMMENT_MAX_LENGTH), 'é'.repeat(REVIEW_COMMENT_MAX_LENGTH)],
  ])('keeps the comment %j trimmed, for both decisions', (comment, kept) => {
    expect(readMockReviewComment({ body: { comment }, isRequired: false })).toEqual({
      comment: kept,
    });
    expect(readMockReviewComment({ body: { comment }, isRequired: true })).toEqual({
      comment: kept,
    });
  });

  it.each([
    [undefined],
    [null],
    [{}],
    [{ comment: null }],
    [{ comment: '' }],
    [{ comment: '  \n' }],
  ])('approves without a comment for the body %j', (body) => {
    expect(readMockReviewComment({ body, isRequired: false })).toEqual({ comment: null });
  });

  it.each([
    [{ comment: '' }, 'blank_comment'],
    [{ comment: ' \t ' }, 'blank_comment'],
    [{}, 'missing'],
    [{ comment: null }, 'string_type'],
    [{ comment: 3 }, 'string_type'],
    [{ comment: 'x'.repeat(REVIEW_COMMENT_MAX_LENGTH + 1) }, 'string_too_long'],
  ])('refuses the request of changes %j with %s', (body, code) => {
    expect(readMockReviewComment({ body, isRequired: true })).toEqual({
      issues: [{ field: 'comment', code }],
    });
  });

  it.each([[undefined], [null], [[]], ['Parfait'], [3]])(
    'refuses the body %j of a request of changes, or anything but an object',
    (body) => {
      expect(readMockReviewComment({ body, isRequired: true })).toEqual({
        issues: [{ field: 'body', code: 'model_attributes_type' }],
      });
    },
  );

  it('refuses a comment too long or of another type to an approval too', () => {
    const tooLong = 'x'.repeat(REVIEW_COMMENT_MAX_LENGTH + 1);

    expect(readMockReviewComment({ body: { comment: tooLong }, isRequired: false })).toEqual({
      issues: [{ field: 'comment', code: 'string_too_long' }],
    });
    expect(readMockReviewComment({ body: { comment: ['Parfait'] }, isRequired: false })).toEqual({
      issues: [{ field: 'comment', code: 'string_type' }],
    });
    expect(readMockReviewComment({ body: ['Parfait'], isRequired: false })).toEqual({
      issues: [{ field: 'body', code: 'model_attributes_type' }],
    });
  });
});

/**
 * Gives a post of the mocks as they start.
 *
 * @param isWanted Tells the post wanted.
 * @returns The first post that matches.
 */
function seedOf(isWanted: (seed: MockPostSeed) => boolean): MockPostSeed {
  const seed = MOCK_POST_SEEDS.find(isWanted);
  if (!seed) {
    throw new Error('The mocks lack the post of the test.');
  }
  return seed;
}

/** Workspace of an editor of Maison Lumen whose posts go out without a review. */
const EDITOR_WORKSPACE: SessionResponse['workspace'] = {
  ...DEMO_ACCOUNT.workspace,
  role: 'editor',
  requires_review: false,
};

/** Draft "Bonne année 2027", on Facebook, whose page asks a review, LinkedIn, TikTok and X. */
const NEW_YEAR = seedOf(({ title }) => title === 'Bonne année 2027');

/** Draft "Témoignage client : la suspension Opaline", on LinkedIn alone. */
const TESTIMONY = seedOf(({ networks }) => networks.join() === 'linkedin');

/**
 * Returns the accounts of the mocks as they start, the Facebook page asking a review.
 *
 * @returns A new state of the accounts.
 */
function startAccounts(): MockAccountsState {
  return {
    accounts: MOCK_ACCOUNTS.map((account) => ({ ...account, workspaceId: MOCK_WORKSPACE_ID })),
  };
}

describe('mockPostNeedsReview', () => {
  it('reviews the post of an editor on the Facebook page, which asks it', () => {
    const accounts = startAccounts();

    expect(mockPostNeedsReview({ workspace: EDITOR_WORKSPACE, post: NEW_YEAR, accounts })).toBe(
      true,
    );
  });

  it('lets that editor send out a post on LinkedIn alone, or on no account', () => {
    const accounts = startAccounts();
    const nowhere = { ...NEW_YEAR, networks: [] };

    expect(mockPostNeedsReview({ workspace: EDITOR_WORKSPACE, post: TESTIMONY, accounts })).toBe(
      false,
    );
    expect(mockPostNeedsReview({ workspace: EDITOR_WORKSPACE, post: nowhere, accounts })).toBe(
      false,
    );
  });

  it('reviews every post of an editor whose posts go through a review', () => {
    const workspace = { ...EDITOR_WORKSPACE, requires_review: true };

    expect(mockPostNeedsReview({ workspace, post: TESTIMONY, accounts: startAccounts() })).toBe(
      true,
    );
  });

  it('reviews again the post of that editor that a review sent back', () => {
    const sentBack = { ...TESTIMONY, status: 'changes_requested' as const };

    expect(
      mockPostNeedsReview({
        workspace: EDITOR_WORKSPACE,
        post: sentBack,
        accounts: startAccounts(),
      }),
    ).toBe(true);
  });

  it('lets an admin send out a post on the Facebook page', () => {
    const workspace = DEMO_ACCOUNT.workspace;

    expect(mockPostNeedsReview({ workspace, post: NEW_YEAR, accounts: startAccounts() })).toBe(
      false,
    );
  });

  it('forgets a disconnected account, and the accounts of another workspace', () => {
    const disconnected = startAccounts();
    disconnected.accounts = disconnected.accounts.map((account) => ({
      ...account,
      status: 'disconnected' as const,
    }));
    const elsewhere = { ...EDITOR_WORKSPACE, id: 'atelier-morel' };

    expect(
      mockPostNeedsReview({ workspace: EDITOR_WORKSPACE, post: NEW_YEAR, accounts: disconnected }),
    ).toBe(false);
    expect(
      mockPostNeedsReview({ workspace: elsewhere, post: NEW_YEAR, accounts: startAccounts() }),
    ).toBe(false);
  });
});
