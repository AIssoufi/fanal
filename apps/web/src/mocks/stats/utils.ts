import type {
  ChartBarResponse,
  NetworkStatsResponse,
  StatsGranularity,
  StatsPeriod,
  StatsResponse,
} from '../../api/types';
import { MS_PER_DAY } from '../../constants/dates';
import {
  MOCK_DEFAULT_STATS_PERIOD,
  MOCK_NETWORK_ORDER,
  MOCK_NETWORK_SHARES,
  MOCK_SHARED_POSTS,
  MOCK_STATS_ACCOUNTS,
  MOCK_STATS_LAST_DAY,
  MOCK_STATS_PERIODS,
  MOCK_TOP_POSTS,
} from './constants';
import type { MockStatsPeriod } from './types';

/** Days of a week, from Monday to Sunday. */
const DAYS_PER_WEEK = 7;

/** Number of Sunday in `Date.getUTCDay`, which the weeks of the API end on. */
const SUNDAY = 0;

/** Characters of a day in ISO 8601, `2026-12-02`. */
const ISO_DAY_LENGTH = 10;

/** Parameters of {@link splitMockDays}. */
export interface SplitMockDaysParams {
  /** First day, in ISO 8601. */
  start: string;
  /** Last day, included, in ISO 8601. */
  end: string;
  /** One range per day, or per week from Monday to Sunday. */
  granularity: StatsGranularity;
}

/**
 * Adds days to a day.
 *
 * @param day Day in ISO 8601.
 * @param days Days to add.
 * @returns The day after them, in ISO 8601.
 */
function addDays(day: string, days: number): string {
  return new Date(Date.parse(day) + days * MS_PER_DAY).toISOString().slice(0, ISO_DAY_LENGTH);
}

/**
 * Tells how many days are left in the week of a day, Sunday included.
 *
 * @param day Day in ISO 8601.
 * @returns 0 on a Sunday, 6 on a Monday.
 */
function daysToSunday(day: string): number {
  const weekday = new Date(day).getUTCDay();
  return weekday === SUNDAY ? 0 : DAYS_PER_WEEK - weekday;
}

/**
 * Cuts days into the ranges of the bars of the chart, as the API does: one per day, or one per
 * week from Monday to Sunday, the first and the last cut to the days.
 *
 * @returns The first and the last day of each range, oldest first; none when the end comes
 *   before the start.
 * @example splitMockDays({ start: '2026-11-30', end: '2026-12-02', granularity: 'week' })
 *   // [{ start: '2026-11-30', end: '2026-12-02' }]
 */
export function splitMockDays({
  start,
  end,
  granularity,
}: SplitMockDaysParams): { start: string; end: string }[] {
  const ranges: { start: string; end: string }[] = [];
  let first = start;
  while (first <= end) {
    const sunday = granularity === 'day' ? first : addDays(first, daysToSunday(first));
    const last = sunday < end ? sunday : end;
    ranges.push({ start: first, end: last });
    first = addDays(last, 1);
  }
  return ranges;
}

/**
 * Shares the figures of a period out between the networks, as the Stats mockup does, in the order
 * of the API.
 *
 * @param period Figures of the period.
 * @returns One row per network.
 */
export function shareMockNetworks(period: MockStatsPeriod): NetworkStatsResponse[] {
  let postsLeft = period.posts;
  const rows = MOCK_NETWORK_SHARES.map((share, index) => {
    const isLast = index === MOCK_NETWORK_SHARES.length - 1;
    const posts = isLast ? postsLeft : Math.round((share.posts / MOCK_SHARED_POSTS) * period.posts);
    postsLeft -= posts;
    return {
      network: share.network,
      posts,
      impressions: Math.round(period.impressions * share.impressions),
      interactions: Math.round(period.interactions * share.interactions),
    };
  });
  return MOCK_NETWORK_ORDER.flatMap((network) => rows.filter((row) => row.network === network));
}

/**
 * Builds the answer of `GET /stats` for a period, from the figures of the Stats mockup.
 *
 * @param period `7d`, `30d` or `90d`.
 * @returns The statistics of the period, which ends on {@link MOCK_STATS_LAST_DAY}.
 */
export function buildMockStats(period: StatsPeriod): StatsResponse {
  const figures = MOCK_STATS_PERIODS[period];
  const ranges = splitMockDays({
    start: figures.start,
    end: MOCK_STATS_LAST_DAY,
    granularity: figures.granularity,
  });
  const chart: ChartBarResponse[] = ranges.map((range, index) => ({
    ...range,
    interactions: figures.bars[index] ?? 0,
  }));
  return {
    period,
    start: figures.start,
    end: MOCK_STATS_LAST_DAY,
    granularity: figures.granularity,
    posts: figures.posts,
    accounts: MOCK_STATS_ACCOUNTS,
    impressions: figures.impressions,
    interactions: figures.interactions,
    chart,
    top_posts: [...MOCK_TOP_POSTS],
    networks: shareMockNetworks(figures),
  };
}

/**
 * Tells whether a value names a period of the API.
 *
 * @param value Any value.
 * @returns Whether it is `7d`, `30d` or `90d`.
 */
function isStatsPeriod(value: string): value is StatsPeriod {
  return Object.hasOwn(MOCK_STATS_PERIODS, value);
}

/**
 * Reads the period of a request of the statistics.
 *
 * @param params Search parameters of the address of the request.
 * @returns The period asked, 30 days without one, or `undefined` for an unknown one, which the
 *   API refuses.
 */
export function readMockStatsPeriod(params: URLSearchParams): StatsPeriod | undefined {
  const value = params.get('period');
  if (value === null) {
    return MOCK_DEFAULT_STATS_PERIOD;
  }
  return isStatsPeriod(value) ? value : undefined;
}
