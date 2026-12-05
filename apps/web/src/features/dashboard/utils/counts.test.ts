import { describe, expect, it } from 'vitest';

import type { AccountResponse, PostResponse, PostTargetResponse } from '../../../api/types';
import { mockAccountOn } from '../../../test/accounts';
import { firstMockPost } from '../../../test/posts';
import { countAccounts, countDrafts, countPublished, countScheduledPosts } from './counts';

/** Thursday 3 December 2026, 08:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T07:00:00Z');

/** A post of the mocks, to change. */
const BASE_POST = firstMockPost(NOW);

/** A published account of a post, to change. */
const BASE_TARGET: PostTargetResponse = {
  account_id: 'facebook',
  network: 'facebook',
  display_name: 'Maison Lumen',
  handle: '@maisonlumen',
  status: 'published',
  published_at: '2026-11-20T08:00:00Z',
  network_answer: null,
  attempts: 1,
  first_attempt_at: '2026-11-20T08:00:00Z',
  last_attempt_at: '2026-11-20T08:00:00Z',
};

/**
 * Builds a post of the tests.
 *
 * @param changes What differs from the base post.
 * @returns The post.
 */
function post(changes: Partial<PostResponse>): PostResponse {
  return { ...BASE_POST, ...changes };
}

/**
 * Builds an account of a post.
 *
 * @param changes What differs from the base account.
 * @returns The account of the post.
 */
function target(changes: Partial<PostTargetResponse>): PostTargetResponse {
  return { ...BASE_TARGET, ...changes };
}

describe('countScheduledPosts', () => {
  it('counts the scheduled posts, and those planned today on the clock of the user', () => {
    const posts = [
      post({ status: 'scheduled', scheduled_at: '2026-12-03T11:00:00Z' }),
      post({ status: 'scheduled', scheduled_at: '2026-12-02T23:00:00Z' }),
      post({ status: 'scheduled', scheduled_at: '2026-12-15T10:00:00Z' }),
      post({ status: 'published', scheduled_at: '2026-12-03T08:00:00Z' }),
      post({ status: 'pending_review', scheduled_at: '2026-12-03T09:00:00Z' }),
      post({ status: 'failed', scheduled_at: '2026-12-03T10:00:00Z' }),
      post({ status: 'draft', scheduled_at: '2026-12-03T12:00:00Z' }),
    ];

    expect(countScheduledPosts({ posts, today: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      total: 3,
      today: 2,
    });
    expect(countScheduledPosts({ posts, today: '2026-12-03', timeZone: 'UTC' })).toEqual({
      total: 3,
      today: 1,
    });
  });

  it.each([
    ['no date', null],
    ['a malformed date', 'demain'],
  ])('counts a scheduled post with %s, never as today', (_case, scheduledAt) => {
    const posts = [post({ status: 'scheduled', scheduled_at: scheduledAt })];

    expect(countScheduledPosts({ posts, today: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      total: 1,
      today: 0,
    });
  });

  it.each([[undefined], [null], [[]]])('counts nothing for %j', (posts) => {
    expect(countScheduledPosts({ posts, today: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      total: 0,
      today: 0,
    });
  });
});

describe('countDrafts', () => {
  it('counts the drafts, and those with a planned date', () => {
    const posts = [
      post({ status: 'draft', scheduled_at: '2026-12-08T08:00:00Z' }),
      post({ status: 'changes_requested', scheduled_at: '2026-12-17T16:30:00Z' }),
      post({ status: 'draft', scheduled_at: null }),
      post({ status: 'draft', scheduled_at: '' }),
    ];

    expect(countDrafts(posts)).toEqual({ total: 4, dated: 2 });
  });

  it.each([[undefined], [null], [[]]])('counts nothing for %j', (posts) => {
    expect(countDrafts(posts)).toEqual({ total: 0, dated: 0 });
  });
});

describe('countPublished', () => {
  it('counts the published accounts of the posts, and the accounts behind them', () => {
    const posts = [
      post({
        targets: [
          target({ account_id: 'facebook', status: 'published' }),
          target({ account_id: 'x', status: 'published' }),
        ],
      }),
      post({
        status: 'failed',
        targets: [
          target({ account_id: 'facebook', status: 'published' }),
          target({ account_id: 'tiktok', status: 'failed' }),
        ],
      }),
      post({ targets: [target({ account_id: 'linkedin', status: 'pending' })] }),
      post({ targets: [] }),
    ];

    expect(countPublished(posts)).toEqual({ publications: 3, accounts: 2 });
  });

  it('reads a post without its accounts as none', () => {
    const withoutTargets = { ...BASE_POST, targets: undefined } as unknown as PostResponse;

    expect(countPublished([withoutTargets])).toEqual({ publications: 0, accounts: 0 });
  });

  it.each([[undefined], [null], [[]]])('counts nothing for %j', (posts) => {
    expect(countPublished(posts)).toEqual({ publications: 0, accounts: 0 });
  });
});

describe('countAccounts', () => {
  /**
   * Builds an account of the workspace.
   *
   * @param changes What differs from the Facebook page of the mocks.
   * @returns The account.
   */
  function account(changes: Partial<AccountResponse>): AccountResponse {
    return { ...mockAccountOn('facebook'), ...changes };
  }

  it('counts the working accounts, and those to reconnect within a week', () => {
    const accounts = [
      account({ status: 'connected', expires_at: null }),
      account({ status: 'connected', expires_at: '2026-12-08T07:00:00Z' }),
      account({ status: 'connected', expires_at: '2026-12-10T07:00:00Z' }),
      account({ status: 'connected', expires_at: '2026-12-11T07:00:00Z' }),
      account({ status: 'connected', expires_at: '2026-12-03T06:59:00Z' }),
      account({ status: 'expired', expires_at: null }),
      account({ status: 'disconnected', expires_at: null }),
    ];

    expect(countAccounts({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toEqual({
      connected: 4,
      expiring: 2,
    });
  });

  it.each([[undefined], [null], [[]]])('counts nothing for %j', (accounts) => {
    expect(countAccounts({ accounts, now: NOW, timeZone: 'Europe/Paris' })).toEqual({
      connected: 0,
      expiring: 0,
    });
  });
});
