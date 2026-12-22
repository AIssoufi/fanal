import type { StatsPeriod, TopPostResponse } from '../../api/types';
import type { MockNetworkShare, MockStatsPeriod } from './types';

/** Last day collected in the mocks: Wednesday 2 December 2026, the day before the mockups. */
export const MOCK_STATS_LAST_DAY = '2026-12-02';

/** Period that `GET /stats` reads without `period`, as the API does. */
export const MOCK_DEFAULT_STATS_PERIOD: StatsPeriod = '30d';

/** Social accounts of Maison Lumen, « sur 5 comptes » in the Stats mockup. */
export const MOCK_STATS_ACCOUNTS = 5;

/**
 * Figures of each period of the Stats mockup, whose bars add up to its interactions. Over 90 days,
 * the period starts in week 36: the two weeks before the 12 of the mockup (S38 to S49) have no
 * interaction, so that the total stays that of the mockup.
 */
export const MOCK_STATS_PERIODS: Readonly<Record<StatsPeriod, MockStatsPeriod>> = {
  '7d': {
    start: '2026-11-26',
    granularity: 'day',
    posts: 9,
    impressions: 11_200,
    interactions: 540,
    bars: [62, 48, 35, 90, 104, 88, 113],
  },
  '30d': {
    start: '2026-11-03',
    granularity: 'week',
    posts: 38,
    impressions: 52_400,
    interactions: 2310,
    bars: [380, 455, 510, 495, 470],
  },
  '90d': {
    start: '2026-09-04',
    granularity: 'week',
    posts: 104,
    impressions: 148_900,
    interactions: 6120,
    bars: [0, 0, 410, 445, 480, 520, 505, 470, 560, 590, 540, 515, 555, 530],
  },
};

/**
 * Share of each network in the figures of the Stats mockup, in its order. The posts of the last
 * one take what the rounding of the others leaves, as the mockup counts them.
 */
export const MOCK_NETWORK_SHARES: readonly MockNetworkShare[] = [
  { network: 'facebook', posts: 12, impressions: 0.34, interactions: 0.3 },
  { network: 'linkedin', posts: 9, impressions: 0.28, interactions: 0.33 },
  { network: 'x', posts: 10, impressions: 0.14, interactions: 0.1 },
  { network: 'youtube', posts: 2, impressions: 0.12, interactions: 0.09 },
  { network: 'tiktok', posts: 5, impressions: 0.12, interactions: 0.18 },
];

/** Posts of the 30 days of the mockup, that {@link MOCK_NETWORK_SHARES} share out. */
export const MOCK_SHARED_POSTS = 38;

/** Order of the networks in the answers of the API. */
export const MOCK_NETWORK_ORDER = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'] as const;

/** The three most engaging posts of the Stats mockup, whatever the period, as the mockup shows. */
export const MOCK_TOP_POSTS: readonly TopPostResponse[] = [
  {
    post_id: '3f0a1b2c-0007-4d5e-9f60-718293a4b5c6',
    title: 'Coulisses de l’atelier',
    body: 'Une journée à l’atelier, du four à la boutique. Merci à toute l’équipe qui rend chaque pièce unique.',
    network: 'linkedin',
    published_at: '2026-12-01T08:30:00Z',
    interactions: 412,
  },
  {
    post_id: '5b1c2d3e-0001-4f5a-8b6c-7d8e9f0a1b2c',
    title: 'Soufflage d’une suspension',
    body: 'Trente secondes de souffle et de rotation\u00a0: une suspension Opaline prend forme au bout de la canne.',
    network: 'tiktok',
    published_at: '2026-11-24T17:00:00Z',
    interactions: 388,
  },
  {
    post_id: '5b1c2d3e-0002-4f5a-8b6c-7d8e9f0a1b2c',
    title: 'Ouverture du samedi',
    body: 'La boutique de l’atelier vous accueille ce samedi de 10 h à 18 h.',
    network: 'facebook',
    published_at: '2026-11-28T09:00:00Z',
    interactions: 254,
  },
];

/** Problem of an unknown period, as the API answers it. */
export const MOCK_INVALID_STATS_REQUEST = {
  status: 422,
  code: 'invalid-request',
  title: 'Invalid request',
} as const;
