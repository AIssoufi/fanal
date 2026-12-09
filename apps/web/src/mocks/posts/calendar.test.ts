import { describe, expect, it } from 'vitest';

import { MOCK_POST_SEEDS, MOCK_WORKSPACE_ID } from './constants';
import { keepsMockCalendarPost, listMockCalendar, readMockCalendarQuery } from './calendar';
import type { MockPostSeed, MockPostsState } from './types';

/**
 * Builds an empty state of the mocks: no post written or deleted.
 *
 * @returns The state.
 */
function freshState(): MockPostsState {
  return { deletedIds: new Set(), savedPosts: new Map() };
}

/**
 * Builds the address of a calendar request with its query.
 *
 * @param query The query, without its `?`.
 * @returns The address.
 */
function urlOf(query: string): URL {
  return new URL(`http://api.test/calendar?${query}`);
}

/** A week of December 2026, in milliseconds. */
const WEEK = {
  start: Date.parse('2026-12-05T09:00:00Z'),
  end: Date.parse('2026-12-12T09:00:00Z'),
};

describe('readMockCalendarQuery', () => {
  it('reads the period and the networks', () => {
    const query = readMockCalendarQuery(
      urlOf(
        'from=2026-12-05T10:00:00%2B01:00&to=2026-12-12T09:00:00Z&networks=x&networks=facebook',
      ),
    );

    expect(query).toEqual({ period: WEEK, networks: ['x', 'facebook'] });
  });

  it.each([
    ['to=2026-12-12T09:00:00Z', [{ field: 'query.from', code: 'missing' }]],
    [
      '',
      [
        { field: 'query.from', code: 'missing' },
        { field: 'query.to', code: 'missing' },
      ],
    ],
    [
      'from=2026-12-05T09:00:00&to=2026-12-12T09:00:00Z',
      [{ field: 'query.from', code: 'timezone_aware' }],
    ],
    [
      'from=2026-12-05T09:00:00Z&to=demain',
      [{ field: 'query.to', code: 'datetime_from_date_parsing' }],
    ],
    [
      'from=2026-12-05T09:00:00Z&to=2026-12-05T09:00:00Z',
      [{ field: 'query.to', code: 'period_order' }],
    ],
    [
      'from=2026-12-12T09:00:00Z&to=2026-12-05T09:00:00Z',
      [{ field: 'query.to', code: 'period_order' }],
    ],
    [
      'from=2026-12-01T00:00:00Z&to=2027-02-01T00:00:01Z',
      [{ field: 'query.to', code: 'period_too_long' }],
    ],
  ])('refuses %j', (query, issues) => {
    expect(readMockCalendarQuery(urlOf(query))).toEqual({ issues, networks: [] });
  });

  it('accepts 62 days', () => {
    expect(
      readMockCalendarQuery(urlOf('from=2026-12-01T00:00:00Z&to=2027-02-01T00:00:00Z')).period,
    ).toBeDefined();
  });
});

describe('keepsMockCalendarPost', () => {
  const seed = MOCK_POST_SEEDS[4];
  if (!seed) {
    throw new Error('No seed.');
  }

  it('keeps a post planned at the start of the period, and not at its end', () => {
    expect(keepsMockCalendarPost({ post: seed, period: WEEK, networks: [] })).toBe(true);
    expect(
      keepsMockCalendarPost({
        post: seed,
        period: { start: WEEK.start - 1, end: WEEK.start },
        networks: [],
      }),
    ).toBe(false);
  });

  it('keeps a post on one of the networks only', () => {
    expect(keepsMockCalendarPost({ post: seed, period: WEEK, networks: ['x', 'tiktok'] })).toBe(
      true,
    );
    expect(keepsMockCalendarPost({ post: seed, period: WEEK, networks: ['tiktok'] })).toBe(false);
  });

  it('leaves out a post without a date', () => {
    expect(
      keepsMockCalendarPost({
        post: { ...seed, scheduledAt: null },
        period: { start: 0, end: Number.MAX_SAFE_INTEGER },
        networks: [],
      }),
    ).toBe(false);
  });
});

describe('listMockCalendar', () => {
  it('gives nothing to another workspace', () => {
    expect(
      listMockCalendar({
        state: freshState(),
        workspaceId: 'autre',
        period: WEEK,
        networks: [],
        now: Date.now(),
      }),
    ).toEqual({ items: [] });
  });

  it('lists the drafts planned in a workspace created during the session, there alone', () => {
    const planned: MockPostSeed = {
      id: 'brouillon-atelier',
      workspaceId: 'atelier-morel',
      title: null,
      body: 'Portes ouvertes',
      thread: [],
      status: 'draft',
      networks: [],
      author: { id: 'jade', name: 'Jade Morel' },
      scheduledAt: '2026-12-07T10:00:00Z',
      changedAgoMs: 0,
    };
    const state: MockPostsState = {
      deletedIds: new Set(),
      savedPosts: new Map([[planned.id, planned]]),
    };
    const listOf = (workspaceId: string) =>
      listMockCalendar({ state, workspaceId, period: WEEK, networks: [], now: Date.now() });

    expect(listOf('atelier-morel').items.map(({ id }) => id)).toEqual([planned.id]);
    expect(listOf(MOCK_WORKSPACE_ID).items.map(({ id }) => id)).not.toContain(planned.id);
    expect(listOf(MOCK_WORKSPACE_ID).items).toHaveLength(4);
  });

  it('lists the posts of the week, the earliest first', () => {
    const list = listMockCalendar({
      state: freshState(),
      workspaceId: MOCK_WORKSPACE_ID,
      period: WEEK,
      networks: [],
      now: Date.now(),
    });

    expect(list.items.map(({ scheduled_at, status }) => [scheduled_at, status])).toEqual([
      ['2026-12-05T09:00:00Z', expect.any(String)],
      ['2026-12-05T09:00:00Z', expect.any(String)],
      ['2026-12-08T08:00:00Z', 'draft'],
      ['2026-12-10T08:30:00Z', 'pending_review'],
    ]);
  });
});
