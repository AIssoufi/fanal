import { describe, expect, it } from 'vitest';

import { MOCK_STATS_PERIODS } from './constants';
import { buildMockStats, readMockStatsPeriod, shareMockNetworks, splitMockDays } from './utils';

describe('splitMockDays', () => {
  it('cuts seven days into days', () => {
    expect(splitMockDays({ start: '2026-11-26', end: '2026-12-02', granularity: 'day' })).toEqual(
      ['26', '27', '28', '29', '30']
        .map((day) => `2026-11-${day}`)
        .concat(['2026-12-01', '2026-12-02'])
        .map((day) => ({ start: day, end: day })),
    );
  });

  it('cuts thirty days into weeks from Monday, the first and the last cut', () => {
    expect(splitMockDays({ start: '2026-11-03', end: '2026-12-02', granularity: 'week' })).toEqual([
      { start: '2026-11-03', end: '2026-11-08' },
      { start: '2026-11-09', end: '2026-11-15' },
      { start: '2026-11-16', end: '2026-11-22' },
      { start: '2026-11-23', end: '2026-11-29' },
      { start: '2026-11-30', end: '2026-12-02' },
    ]);
  });

  it('cuts ninety days into fourteen weeks, from a Friday', () => {
    const weeks = splitMockDays({ start: '2026-09-04', end: '2026-12-02', granularity: 'week' });

    expect(weeks).toHaveLength(14);
    expect(weeks[0]).toEqual({ start: '2026-09-04', end: '2026-09-06' });
    expect(weeks[1]).toEqual({ start: '2026-09-07', end: '2026-09-13' });
  });

  it('keeps a lone Sunday, and gives nothing when the end comes first', () => {
    expect(splitMockDays({ start: '2026-12-06', end: '2026-12-06', granularity: 'week' })).toEqual([
      { start: '2026-12-06', end: '2026-12-06' },
    ]);
    expect(splitMockDays({ start: '2026-12-02', end: '2026-12-01', granularity: 'day' })).toEqual(
      [],
    );
  });
});

describe('shareMockNetworks', () => {
  it('shares thirty days out as the mockup, in the order of the API', () => {
    expect(shareMockNetworks(MOCK_STATS_PERIODS['30d'])).toEqual([
      { network: 'facebook', posts: 12, impressions: 17_816, interactions: 693 },
      { network: 'linkedin', posts: 9, impressions: 14_672, interactions: 762 },
      { network: 'youtube', posts: 2, impressions: 6288, interactions: 208 },
      { network: 'tiktok', posts: 5, impressions: 6288, interactions: 416 },
      { network: 'x', posts: 10, impressions: 7336, interactions: 231 },
    ]);
  });

  it('gives the last network of the mockup the posts that the rounding leaves', () => {
    const posts = shareMockNetworks(MOCK_STATS_PERIODS['7d']).map((row) => [
      row.network,
      row.posts,
    ]);

    expect(posts).toEqual([
      ['facebook', 3],
      ['linkedin', 2],
      ['youtube', 0],
      ['tiktok', 2],
      ['x', 2],
    ]);
  });
});

describe('buildMockStats', () => {
  it.each([
    ['7d', '2026-11-26', 'day', 7],
    ['30d', '2026-11-03', 'week', 5],
    ['90d', '2026-09-04', 'week', 14],
  ] as const)('answers %s from %s by %s, in %i bars', (period, start, granularity, bars) => {
    const stats = buildMockStats(period);

    expect(stats).toMatchObject({ period, start, end: '2026-12-02', granularity, accounts: 5 });
    expect(stats.chart).toHaveLength(bars);
    expect(stats.chart.reduce((sum, bar) => sum + bar.interactions, 0)).toBe(stats.interactions);
    expect(stats.top_posts.map((post) => post.title)).toEqual([
      'Coulisses de l’atelier',
      'Soufflage d’une suspension',
      'Ouverture du samedi',
    ]);
  });
});

describe('readMockStatsPeriod', () => {
  it('reads the period asked, 30 days without one', () => {
    expect(readMockStatsPeriod(new URLSearchParams('period=7d'))).toBe('7d');
    expect(readMockStatsPeriod(new URLSearchParams('period=90d'))).toBe('90d');
    expect(readMockStatsPeriod(new URLSearchParams())).toBe('30d');
  });

  it.each(['30', '', '30D', '1y', 'constructor', 'toString'])(
    'refuses the unknown period "%s"',
    (period) => {
      expect(readMockStatsPeriod(new URLSearchParams({ period }))).toBeUndefined();
    },
  );
});
