import { describe, expect, it } from 'vitest';

import type { DashboardPost } from '../types';
import { findQuietWeekend, formatTip } from './tip';

/** Parameters of {@link postOn}. */
interface PostOnParams {
  /** Its day, `YYYY-MM-DD`. */
  date: string;
  /** Its state; scheduled by default. */
  status?: DashboardPost['status'];
}

/**
 * Builds a post of the coming days.
 *
 * @param params Its day and its state.
 * @returns The post.
 */
function postOn({ date, status = 'scheduled' }: PostOnParams): DashboardPost {
  return {
    id: `${date}-${status}`,
    date,
    time: '10:00',
    title: 'Atelier',
    status,
    networks: ['x'],
  };
}

describe('findQuietWeekend', () => {
  it('skips the weekend with a post, as on the day of the Dashboard mockup', () => {
    const posts = [
      postOn({ date: '2026-12-05' }),
      postOn({ date: '2026-12-12', status: 'pending_review' }),
    ];

    expect(findQuietWeekend({ posts, today: '2026-12-03' })).toBe('2026-12-12');
  });

  it('skips a weekend with a post on its Sunday only', () => {
    expect(findQuietWeekend({ posts: [postOn({ date: '2026-12-06' })], today: '2026-12-03' })).toBe(
      '2026-12-12',
    );
  });

  it('gives the coming weekend when it has no scheduled post, drafts aside', () => {
    const posts = [
      postOn({ date: '2026-12-05', status: 'draft' }),
      postOn({ date: '2026-12-06', status: 'published' }),
    ];

    expect(findQuietWeekend({ posts, today: '2026-12-03' })).toBe('2026-12-05');
  });

  it('looks from the Saturday after today, and two weeks ahead at most', () => {
    expect(findQuietWeekend({ posts: [postOn({ date: '2026-12-12' })], today: '2026-12-05' })).toBe(
      '2026-12-19',
    );
    const busy = [postOn({ date: '2026-12-12' }), postOn({ date: '2026-12-19' })];
    expect(findQuietWeekend({ posts: busy, today: '2026-12-05' })).toBeUndefined();
    expect(findQuietWeekend({ posts: busy, today: '2026-12-04' })).toBe('2026-12-05');
  });

  it('keeps a Saturday 14 days ahead, not one 15 days ahead', () => {
    const busy = [postOn({ date: '2026-12-05' }), postOn({ date: '2026-12-12' })];

    expect(findQuietWeekend({ posts: busy, today: '2026-12-05' })).toBe('2026-12-19');
    expect(findQuietWeekend({ posts: busy, today: '2026-12-04' })).toBeUndefined();
  });

  it.each([[''], ['2026-02-30']])('finds none from %j', (today) => {
    expect(findQuietWeekend({ posts: [], today })).toBeUndefined();
  });
});

describe('formatTip', () => {
  it('writes the tip of the Dashboard mockup, with TikTok', () => {
    expect(formatTip({ saturday: '2026-12-12', hasTikTok: true })).toBe(
      'Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur TikTok le samedi garderait le fil actif.',
    );
  });

  it('writes a tip without TikTok, and the first of the month as an ordinal', () => {
    expect(formatTip({ saturday: '2027-05-01', hasTikTok: false })).toBe(
      'Aucune publication n’est prévue le week-end du 1er mai. Une publication le samedi garderait le fil actif.',
    );
  });

  it.each([[''], ['samedi']])('writes nothing for %j', (saturday) => {
    expect(formatTip({ saturday, hasTikTok: true })).toBe('');
  });
});
