import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../api/types';
import { firstMockPost } from '../../../test/posts';
import type { DashboardPost } from '../types';
import {
  formatNetworkNames,
  formatScheduledCount,
  formatTodayMeta,
  getTodayPosts,
  toDashboardPosts,
} from './posts';

/** Thursday 3 December 2026, 09:00 in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** A post of the mocks, to change. */
const BASE_POST = firstMockPost(NOW);

/**
 * Builds a post of the tests.
 *
 * @param changes What differs from the base post.
 * @returns The post.
 */
function post(changes: Partial<PostResponse>): PostResponse {
  return { ...BASE_POST, ...changes };
}

/** A post of the dashboard, to change. */
const BASE_ENTRY: DashboardPost = {
  id: 'portrait',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

describe('toDashboardPosts', () => {
  it('places the posts on the clock of the user with their state', () => {
    const posts = [
      post({
        id: 'a',
        title: 'Portrait',
        status: 'pending_review',
        scheduled_at: '2026-12-02T23:30:00Z',
      }),
      post({
        id: 'b',
        title: 'Fil',
        status: 'changes_requested',
        scheduled_at: '2026-12-08T08:00:00Z',
      }),
    ];

    expect(toDashboardPosts({ posts, timeZone: 'Europe/Paris' })).toEqual([
      expect.objectContaining({
        id: 'a',
        date: '2026-12-03',
        time: '00:30',
        title: 'Portrait',
        status: 'pending_review',
      }),
      expect.objectContaining({
        id: 'b',
        date: '2026-12-08',
        time: '09:00',
        title: 'Fil',
        status: 'changes_requested',
      }),
    ]);
  });

  it('leaves out a post without a readable date', () => {
    const posts = [
      post({ id: 'a', scheduled_at: null }),
      post({ id: 'b', scheduled_at: 'demain' }),
      post({ id: 'c', scheduled_at: '2026-12-05T09:00:00Z' }),
    ];

    expect(toDashboardPosts({ posts, timeZone: 'Europe/Paris' }).map(({ id }) => id)).toEqual([
      'c',
    ]);
  });

  it.each([[undefined], [null], [[]]])('gives nothing for %j', (posts) => {
    expect(toDashboardPosts({ posts, timeZone: 'Europe/Paris' })).toEqual([]);
  });
});

describe('getTodayPosts', () => {
  it('keeps the scheduled posts of the day', () => {
    const posts: DashboardPost[] = [
      { ...BASE_ENTRY, id: 'noon' },
      { ...BASE_ENTRY, id: 'published', status: 'published' },
      { ...BASE_ENTRY, id: 'review', status: 'pending_review' },
      { ...BASE_ENTRY, id: 'draft', status: 'draft' },
      { ...BASE_ENTRY, id: 'tomorrow', date: '2026-12-04' },
      { ...BASE_ENTRY, id: 'evening', time: '18:00' },
    ];

    expect(getTodayPosts({ posts, today: '2026-12-03' }).map(({ id }) => id)).toEqual([
      'noon',
      'evening',
    ]);
  });

  it('keeps nothing from an empty week or a malformed day', () => {
    expect(getTodayPosts({ posts: [], today: '2026-12-03' })).toEqual([]);
    expect(getTodayPosts({ posts: [BASE_ENTRY], today: '' })).toEqual([]);
  });
});

describe('formatScheduledCount', () => {
  it.each([
    [2, '2 publications programmées'],
    [1, '1 publication programmée'],
    [1500, '1\u202f500 publications programmées'],
  ])('writes %d as %s', (count, text) => {
    expect(formatScheduledCount(count)).toBe(text);
  });

  it.each([[0], [-1], [1.5], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    'writes none for %d',
    (count) => {
      expect(formatScheduledCount(count)).toBe('Aucune publication programmée');
    },
  );
});

describe('formatTodayMeta', () => {
  it.each([
    [['linkedin'], 'scheduled', 'LinkedIn · Programmée'],
    [['facebook', 'x'], 'scheduled', 'Facebook, X · Programmée'],
    [['tiktok'], 'pending_review', 'TikTok · À valider'],
    [[], 'scheduled', 'Programmée'],
  ] as const)('writes %j %s as %s', (networks, status, text) => {
    expect(formatTodayMeta({ networks: [...networks], status })).toBe(text);
  });
});

describe('formatNetworkNames', () => {
  it.each([
    [['tiktok', 'x'], 'TikTok, X'],
    [['linkedin'], 'LinkedIn'],
    [[], ''],
  ] as const)('writes %j as %j', (networks, names) => {
    expect(formatNetworkNames({ networks: [...networks] })).toBe(names);
  });
});
