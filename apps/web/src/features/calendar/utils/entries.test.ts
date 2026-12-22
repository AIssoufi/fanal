import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../api/types';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
import type { CalendarEntry } from '../types';
import {
  countEntries,
  formatEntryMoment,
  formatHour,
  formatUpcomingMeta,
  getSelectedEntry,
  getUpcomingEntries,
  groupEntriesByDay,
  keepVisibleNetworks,
  toCalendarEntries,
} from './entries';

/** Time of the requests of the tests, before the posts of the mocks: 3 December 2026. */
const NOW = Date.UTC(2026, 11, 3, 8);

/**
 * Gives the post « Ouverture du week-end » of the mocks, with other values.
 *
 * @param values Values that differ.
 * @returns The post, as the API answers it.
 */
function post(values: Partial<PostResponse> = {}): PostResponse {
  const seed = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled');
  if (!seed) {
    throw new Error('No scheduled seed.');
  }
  return { ...toMockPost({ seed, now: NOW }), ...values };
}

/**
 * Builds an entry of the calendar.
 *
 * @param values Values that differ from a scheduled post on X, on 3 December at noon.
 * @returns The entry.
 */
function entry(values: Partial<CalendarEntry> = {}): CalendarEntry {
  return {
    id: 'id',
    date: '2026-12-03',
    time: '12:00',
    title: 'Portrait de verrier',
    status: 'scheduled',
    networks: ['x'],
    ...values,
  };
}

describe('toCalendarEntries', () => {
  it('places a post on the clock of the user, with its networks once each', () => {
    const [placed] = toCalendarEntries({ posts: [post()], timeZone: 'Europe/Paris' });

    expect(placed).toEqual({
      id: post().id,
      date: '2026-12-05',
      time: '10:00',
      title: 'Ouverture du week-end',
      status: 'scheduled',
      networks: ['facebook', 'x'],
      canMove: true,
    });
  });

  it('says that a post does not move when the API refuses it, or says nothing', () => {
    const refused = post({ move: { allowed: false, reason: 'published' } });
    const silent = { ...post(), move: undefined } as unknown as PostResponse;

    const entries = toCalendarEntries({ posts: [refused, silent], timeZone: 'Europe/Paris' });

    expect(entries.map(({ canMove }) => canMove)).toEqual([false, false]);
  });

  it('draws each network once, in the order of the accounts of the post', () => {
    const [facebook, x] = post().targets;
    if (!facebook || !x) {
      throw new Error('The post has no targets on Facebook and X.');
    }
    const twoAccountsOnX = post({ targets: [x, facebook, { ...x, account_id: 'other' }] });

    const [placed] = toCalendarEntries({ posts: [twoAccountsOnX], timeZone: 'Europe/Paris' });

    expect(placed?.networks).toEqual(['x', 'facebook']);
  });

  it('moves a post to the day of the user', () => {
    const late = post({ scheduled_at: '2026-12-05T23:30:00Z' });

    expect(toCalendarEntries({ posts: [late], timeZone: 'Europe/Paris' })[0]).toMatchObject({
      date: '2026-12-06',
      time: '00:30',
    });
  });

  it.each([
    ['draft', 'draft'],
    ['pending_review', 'pending_review'],
    ['changes_requested', 'draft'],
    ['scheduled', 'scheduled'],
    ['published', 'published'],
    ['failed', 'failed'],
  ] as const)('draws a %s post as %s', (status, expected) => {
    const [placed] = toCalendarEntries({ posts: [post({ status })], timeZone: 'Europe/Paris' });

    expect(placed?.status).toBe(expected);
  });

  it('names a post without a title by the start of its text', () => {
    const [placed] = toCalendarEntries({
      posts: [post({ title: null, body: 'Arrivage jeudi.' })],
      timeZone: 'Europe/Paris',
    });

    expect(placed?.title).toBe('Arrivage jeudi.');
  });

  it.each([null, 'pas une date'])('leaves out a post whose date is %j', (scheduledAt) => {
    expect(
      toCalendarEntries({ posts: [post({ scheduled_at: scheduledAt })], timeZone: 'Europe/Paris' }),
    ).toEqual([]);
  });
});

describe('keepVisibleNetworks', () => {
  it('drops the badges of the hidden networks, and the entries left without one', () => {
    const entries = [
      entry({ id: 'both', networks: ['facebook', 'x'] }),
      entry({ id: 'x', networks: ['x'] }),
      entry({ id: 'none', networks: [] }),
    ];

    expect(keepVisibleNetworks({ entries, hidden: new Set(['x']) })).toEqual([
      entry({ id: 'both', networks: ['facebook'] }),
      entry({ id: 'none', networks: [] }),
    ]);
  });

  it('keeps everything without a hidden network', () => {
    const entries = [entry()];

    expect(keepVisibleNetworks({ entries, hidden: new Set() })).toEqual(entries);
  });
});

describe('groupEntriesByDay', () => {
  it('groups the entries of each day in their order', () => {
    const first = entry({ id: 'a' });
    const second = entry({ id: 'b', time: '18:00' });
    const other = entry({ id: 'c', date: '2026-12-05' });

    const byDay = groupEntriesByDay([first, other, second]);

    expect(byDay.get('2026-12-03')).toEqual([first, second]);
    expect(byDay.get('2026-12-05')).toEqual([other]);
    expect(byDay.get('2026-12-04')).toBeUndefined();
    expect(groupEntriesByDay([]).size).toBe(0);
  });
});

describe('countEntries', () => {
  it('counts each state of the counters, but not the failed posts', () => {
    const entries = [
      entry({ status: 'scheduled' }),
      entry({ status: 'scheduled' }),
      entry({ status: 'draft' }),
      entry({ status: 'published' }),
      entry({ status: 'failed' }),
      entry({ status: 'pending_review' }),
    ];

    expect(countEntries(entries)).toEqual({
      scheduled: 2,
      pendingReview: 1,
      draft: 1,
      published: 1,
    });
    expect(countEntries([])).toEqual({ scheduled: 0, pendingReview: 0, draft: 0, published: 0 });
  });
});

describe('getUpcomingEntries', () => {
  it('lists the entries from today on that are still to go out, six at most', () => {
    const entries = [
      entry({ id: 'past', date: '2026-12-02' }),
      entry({ id: 'published', status: 'published' }),
      entry({ id: 'failed', status: 'failed' }),
      entry({ id: 'draft', status: 'draft' }),
      entry({ id: 'review', status: 'pending_review' }),
      ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => entry({ id, date: '2026-12-10' })),
    ];

    const upcoming = getUpcomingEntries({ entries, today: '2026-12-03' });

    expect(upcoming.map(({ id }) => id)).toEqual(['draft', 'review', 'a', 'b', 'c', 'd']);
  });

  it('keeps an entry of today, whatever its time', () => {
    const entries = [entry({ time: '00:00' })];

    expect(getUpcomingEntries({ entries, today: '2026-12-03' })).toEqual(entries);
    expect(getUpcomingEntries({ entries, today: '2026-12-04' })).toEqual([]);
  });
});

describe('formatUpcomingMeta', () => {
  it.each([
    [['linkedin'], '12 h 00 · LinkedIn'],
    [['facebook', 'x'], '12 h 00 · Facebook, X'],
    [[], '12 h 00'],
  ] as const)('writes the networks %j', (networks, expected) => {
    expect(formatUpcomingMeta({ time: '12:00', networks: [...networks] })).toBe(expected);
  });
});

describe('formatHour', () => {
  it.each([
    ['12:00', '12 h 00'],
    ['09:30', '09 h 30'],
  ])('writes %s as %s', (time, expected) => {
    expect(formatHour(time)).toBe(expected);
  });
});

describe('formatEntryMoment', () => {
  it.each([
    ['2026-12-03', '12:00', 'Jeudi 3 décembre à 12 h 00'],
    ['2026-12-01', '09:30', 'Mardi 1er décembre à 09 h 30'],
  ])('writes %s at %s as %j', (date, time, expected) => {
    expect(formatEntryMoment({ date, time })).toBe(expected);
  });
});

describe('getSelectedEntry', () => {
  const entries = [
    entry({ id: 'monday', date: '2026-11-30', time: '09:00' }),
    entry({ id: 'noon', date: '2026-12-03', time: '12:00' }),
    entry({ id: 'evening', date: '2026-12-03', time: '18:00' }),
  ];

  it('picks the post asked for', () => {
    expect(getSelectedEntry({ entries, selectedId: 'monday' })?.id).toBe('monday');
  });

  it('picks the next post to go out when none is asked for, or an unknown one', () => {
    const now = { date: '2026-12-03', time: '09:00' };

    expect(getSelectedEntry({ entries, now })?.id).toBe('noon');
    expect(getSelectedEntry({ entries, selectedId: 'other', now })?.id).toBe('noon');
    expect(getSelectedEntry({ entries, now: { date: '2026-12-03', time: '12:00' } })?.id).toBe(
      'noon',
    );
  });

  it('picks the first post of a past week, or without the time', () => {
    expect(getSelectedEntry({ entries, now: { date: '2026-12-10', time: '08:00' } })?.id).toBe(
      'monday',
    );
    expect(getSelectedEntry({ entries })?.id).toBe('monday');
  });

  it('picks nothing in a week without a post', () => {
    expect(getSelectedEntry({ entries: [] })).toBeUndefined();
  });
});
