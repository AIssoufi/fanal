import { describe, expect, it } from 'vitest';

import type { Network, PostResponse, PostStatus } from '../../../api/types';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { CAMILLE } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
import {
  affectedFrom,
  findAffectedPosts,
  formatAffectedPosts,
  formatPlannedDays,
} from './affectedPosts';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris. */
const NOW = new Date('2026-12-03T07:00:00Z');

/** End of the token of the TikTok account of the demo, 5 days after the seed. */
const TIKTOK_END = '2026-12-08T07:00:00Z';

/** Id of the TikTok account of Maison Lumen in the mocks. */
const TIKTOK_ID = MOCK_SOCIAL_ACCOUNTS.tiktok;

/** Values of a post that {@link postWith} changes. */
interface PostValues {
  /** Status of the post. */
  status?: PostStatus;
  /** Planned date of the post. */
  scheduledAt?: string | null;
  /** Networks of its accounts. */
  networks?: readonly Network[];
}

/**
 * Builds a post of Maison Lumen, a draft on TikTok planned on 17 December by default.
 *
 * @param values What differs from the default.
 * @returns The post, as the API answers it.
 */
function postWith({
  status = 'draft',
  scheduledAt = '2026-12-17T16:30:00Z',
  networks = ['tiktok'],
}: PostValues = {}): PostResponse {
  return toMockPost({
    seed: {
      id: crypto.randomUUID(),
      title: null,
      body: 'Soufflage en direct.',
      thread: [],
      status,
      networks,
      author: CAMILLE,
      scheduledAt,
      changedAgoMs: 0,
    },
    now: NOW.getTime(),
  });
}

describe('affectedFrom', () => {
  it('takes the end of the token while it is to come', () => {
    expect(
      affectedFrom({ account: { status: 'connected', expires_at: TIKTOK_END }, now: NOW }),
    ).toEqual(new Date(TIKTOK_END));
  });

  it('takes now for an expired account, whatever its end', () => {
    expect(
      affectedFrom({ account: { status: 'expired', expires_at: TIKTOK_END }, now: NOW }),
    ).toEqual(NOW);
  });

  it('takes now once the end passed, at the end exactly too', () => {
    const account = { status: 'connected' as const, expires_at: NOW.toISOString() };

    expect(affectedFrom({ account, now: NOW })).toEqual(NOW);
    expect(
      affectedFrom({ account: { ...account, expires_at: '2026-12-01T00:00:00Z' }, now: NOW }),
    ).toEqual(NOW);
  });

  it.each([null, undefined, 'bientôt'])('takes now without an end it can read: %s', (end) => {
    expect(affectedFrom({ account: { status: 'connected', expires_at: end }, now: NOW })).toEqual(
      NOW,
    );
  });

  it('takes the real now for a missing or invalid current time', () => {
    const before = Date.now();

    const from = affectedFrom({ now: new Date(Number.NaN) });

    expect(from.getTime()).toBeGreaterThanOrEqual(before);
    expect(affectedFrom({}).getTime()).toBeGreaterThanOrEqual(before);
  });
});

describe('findAffectedPosts', () => {
  const from = new Date(TIKTOK_END);

  it('keeps the posts still to go out on the account after the end, the earliest first', () => {
    const newYear = postWith({ scheduledAt: '2026-12-31T15:00:00Z', networks: ['x', 'tiktok'] });
    const live = postWith();
    const review = postWith({ status: 'pending_review', scheduledAt: '2026-12-20T09:00:00Z' });
    const changes = postWith({ status: 'changes_requested', scheduledAt: '2026-12-21T09:00:00Z' });
    const scheduled = postWith({ status: 'scheduled', scheduledAt: '2026-12-22T09:00:00Z' });

    expect(
      findAffectedPosts({
        posts: [newYear, live, review, changes, scheduled],
        accountId: TIKTOK_ID,
        from,
      }),
    ).toEqual([live, review, changes, scheduled, newYear]);
  });

  it('leaves out the posts planned before the end, and keeps one planned at the end', () => {
    const before = postWith({ status: 'scheduled', scheduledAt: '2026-12-08T06:59:59Z' });
    const atEnd = postWith({ status: 'scheduled', scheduledAt: TIKTOK_END });

    expect(findAffectedPosts({ posts: [before, atEnd], accountId: TIKTOK_ID, from })).toEqual([
      atEnd,
    ]);
  });

  it('leaves out the posts without a date, on other accounts, or already out', () => {
    const posts = [
      postWith({ scheduledAt: null }),
      postWith({ scheduledAt: 'le 17' }),
      postWith({ networks: ['x'] }),
      postWith({ status: 'published' }),
      postWith({ status: 'failed' }),
    ];

    expect(findAffectedPosts({ posts, accountId: TIKTOK_ID, from })).toEqual([]);
  });

  it('keeps nothing without an account or posts', () => {
    expect(findAffectedPosts({ posts: [postWith()], from })).toEqual([]);
    expect(findAffectedPosts({ posts: [postWith()], accountId: '', from })).toEqual([]);
    expect(findAffectedPosts({ accountId: TIKTOK_ID, from })).toEqual([]);
  });
});

describe('formatPlannedDays', () => {
  it('names the days of the mockup, with their shared month once', () => {
    expect(formatPlannedDays({ dates: ['2026-12-31T15:00:00Z', '2026-12-17T16:30:00Z'] })).toBe(
      'le 17 et le 31 décembre',
    );
  });

  it('names a single day', () => {
    expect(formatPlannedDays({ dates: ['2026-12-17T16:30:00Z'] })).toBe('le 17 décembre');
  });

  it('names the month of each group of days', () => {
    expect(
      formatPlannedDays({
        dates: ['2026-11-28T10:00:00Z', '2026-12-03T10:00:00Z', '2026-12-17T10:00:00Z'],
      }),
    ).toBe('le 28 novembre, le 3 et le 17 décembre');
  });

  it('names each day once, on the calendar of the user', () => {
    const dates = ['2026-12-17T08:00:00Z', '2026-12-17T16:30:00Z', '2026-12-31T23:30:00Z'];

    expect(formatPlannedDays({ dates, timeZone: 'Europe/Paris' })).toBe(
      'le 17 décembre et le 1er janvier',
    );
    expect(formatPlannedDays({ dates, timeZone: 'America/New_York' })).toBe(
      'le 17 et le 31 décembre',
    );
  });

  it('writes the first day of a month as an ordinal, and no other', () => {
    expect(
      formatPlannedDays({
        dates: ['2026-12-01T10:00:00Z', '2026-12-11T10:00:00Z', '2026-12-21T10:00:00Z'],
      }),
    ).toBe('le 1er, le 11 et le 21 décembre');
    expect(
      formatPlannedDays({
        dates: [
          '2026-12-01T10:00:00Z',
          '2026-12-11T10:00:00Z',
          '2026-12-21T10:00:00Z',
          '2027-02-01T10:00:00Z',
        ],
      }),
    ).toBe('du 1er décembre au 1er février');
  });

  it('gives the first and the last of more than three days', () => {
    expect(
      formatPlannedDays({
        dates: [
          '2026-12-03T10:00:00Z',
          '2026-12-10T10:00:00Z',
          '2026-12-17T10:00:00Z',
          '2027-01-07T10:00:00Z',
        ],
      }),
    ).toBe('du 3 décembre au 7 janvier');
  });

  it('leaves out the missing and malformed dates', () => {
    expect(formatPlannedDays({ dates: [null, undefined, '', 'demain'] })).toBe('');
    expect(formatPlannedDays({ dates: [null, '2026-12-17T16:30:00Z'] })).toBe('le 17 décembre');
  });

  it('takes Paris for an unknown time zone', () => {
    expect(formatPlannedDays({ dates: ['2026-12-31T23:30:00Z'], timeZone: 'Mars/Olympus' })).toBe(
      'le 1er janvier',
    );
  });
});

describe('formatAffectedPosts', () => {
  it('tells the drafts of the Reconnect mockup', () => {
    const posts = [postWith(), postWith({ scheduledAt: '2026-12-31T15:00:00Z' })];

    expect(formatAffectedPosts({ posts })).toBe(
      '2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire.',
    );
  });

  it('takes the singular for one draft', () => {
    expect(formatAffectedPosts({ posts: [postWith()] })).toBe(
      '1 brouillon prévu sur ce compte, le 17 décembre, ne pourra pas être publié si la connexion expire.',
    );
  });

  it('tells posts when some are not drafts', () => {
    const posts = [
      postWith(),
      postWith({ status: 'scheduled', scheduledAt: '2026-12-20T09:00:00Z' }),
    ];

    expect(formatAffectedPosts({ posts })).toBe(
      '2 publications prévues sur ce compte, le 17 et le 20 décembre, ne pourront pas être publiées si la connexion expire.',
    );
    expect(formatAffectedPosts({ posts: [postWith({ status: 'pending_review' })] })).toBe(
      '1 publication prévue sur ce compte, le 17 décembre, ne pourra pas être publiée si la connexion expire.',
    );
  });

  it('waits for a reconnection once the account expired', () => {
    expect(formatAffectedPosts({ posts: [postWith()], isExpired: true })).toBe(
      '1 brouillon prévu sur ce compte, le 17 décembre, ne pourra pas être publié tant que le compte n’est pas reconnecté.',
    );
  });

  it('tells nothing without a post', () => {
    expect(formatAffectedPosts({ posts: [] })).toBeUndefined();
    expect(formatAffectedPosts({})).toBeUndefined();
  });
});
