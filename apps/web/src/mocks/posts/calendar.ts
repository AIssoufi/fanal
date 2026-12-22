import type { Network, PostListResponse, ProblemIssue, SessionResponse } from '../../api/types';
import { MS_PER_DAY } from '../../constants/dates';
import type { MockPostSeed, MockPostsState } from './types';
import { getMockChangedAt, listWorkspaceMockPosts, toMockPost } from './utils';

/** Longest period that `GET /calendar` reads, in days, as the API allows. */
const CALENDAR_MAX_DAYS = 62;

/** End of a moment that gives its offset: `Z`, or `+01:00`. */
const OFFSET_PATTERN = /(?:Z|[+-]\d{2}:?\d{2})$/iu;

/** Period of a calendar, in milliseconds since 1970: from `start`, included, to `end`, excluded. */
export interface MockPeriod {
  /** Start of the period, included. */
  start: number;
  /** End of the period, excluded. */
  end: number;
}

/** Query of `GET /calendar`, as the mocks read it. */
export interface MockCalendarQuery {
  /** The period, when the query is valid. */
  period?: MockPeriod;
  /** Networks to keep; every network when empty. */
  networks: string[];
  /** Refused values, as the API names them, when the query is not valid. */
  issues?: ProblemIssue[];
}

/** Parameters of {@link readMoment}. */
interface ReadMomentParams {
  /** Query of the request. */
  params: URLSearchParams;
  /** Name of the moment in the query. */
  name: 'from' | 'to';
}

/** One moment of the period, or the issue that refuses it. */
interface ReadMomentResult {
  /** The moment, in milliseconds since 1970, when it is valid. */
  moment?: number;
  /** The issue, as the API names it, when it is not. */
  issue?: ProblemIssue;
}

/**
 * Reads one moment of the period, as the API reads it.
 *
 * @param params The query and the name of the moment.
 * @returns The moment, or the issue that refuses it.
 */
function readMoment({ params, name }: ReadMomentParams): ReadMomentResult {
  const field = `query.${name}`;
  const value = params.get(name);
  if (value === null) {
    return { issue: { field, code: 'missing' } };
  }
  const moment = Date.parse(value);
  if (Number.isNaN(moment)) {
    return { issue: { field, code: 'datetime_from_date_parsing' } };
  }
  if (!OFFSET_PATTERN.test(value)) {
    return { issue: { field, code: 'timezone_aware' } };
  }
  return { moment };
}

/**
 * Reads the query of `GET /calendar` from the address of a request, as the API does: both moments
 * with their offset, an end after the start, 62 days at most.
 *
 * @param url Address of the request.
 * @returns The period and the networks, or the issues of the query.
 * @example readMockCalendarQuery(new URL('http://api/calendar?from=…&to=…&networks=x'))
 */
export function readMockCalendarQuery(url: URL): MockCalendarQuery {
  const params = url.searchParams;
  const networks = params.getAll('networks');
  const start = readMoment({ params, name: 'from' });
  const end = readMoment({ params, name: 'to' });
  const issues = [start.issue, end.issue].filter((issue) => issue !== undefined);
  if (start.moment === undefined || end.moment === undefined) {
    return { networks, issues };
  }
  if (end.moment <= start.moment) {
    return { networks, issues: [{ field: 'query.to', code: 'period_order' }] };
  }
  if (end.moment - start.moment > CALENDAR_MAX_DAYS * MS_PER_DAY) {
    return { networks, issues: [{ field: 'query.to', code: 'period_too_long' }] };
  }
  return { networks, period: { start: start.moment, end: end.moment } };
}

/** Parameters of {@link keepsMockCalendarPost}. */
export interface KeepsMockCalendarPostParams {
  /** Post of the mocks. */
  post: MockPostSeed;
  /** Period of the calendar. */
  period: MockPeriod;
  /** Networks to keep; every network when empty. */
  networks: readonly string[];
}

/**
 * Tells whether a calendar keeps a post: planned in the period, on one of the networks.
 *
 * @param params The post, the period and the networks.
 * @returns Whether the post is in the calendar.
 */
export function keepsMockCalendarPost({
  post,
  period,
  networks,
}: KeepsMockCalendarPostParams): boolean {
  const plannedAt = post.scheduledAt === null ? Number.NaN : Date.parse(post.scheduledAt);
  const isInPeriod = plannedAt >= period.start && plannedAt < period.end;
  const isOnNetwork =
    networks.length === 0 || post.networks.some((network: Network) => networks.includes(network));
  return isInPeriod && isOnNetwork;
}

/** Parameters of {@link listMockCalendar}. */
export interface ListMockCalendarParams {
  /** State of the mocks, which knows the deleted posts. */
  state: MockPostsState;
  /** Workspace of the caller, whose posts alone are listed. */
  workspaceId: string;
  /** Period of the calendar. */
  period: MockPeriod;
  /** Networks to keep; every network when empty. */
  networks: readonly string[];
  /** Time of the request, in milliseconds since 1970. */
  now: number;
  /** Workspace of the caller, whose role decides which posts they may move; an admin by default. */
  caller?: SessionResponse['workspace'];
}

/**
 * Lists the posts of a workspace planned in a period, as the API does: the earliest first, then
 * the last changed.
 *
 * @param params The state, the workspace, the period, the networks and the time.
 * @returns The answer of `GET /calendar`.
 */
export function listMockCalendar({
  state,
  workspaceId,
  period,
  networks,
  now,
  caller,
}: ListMockCalendarParams): PostListResponse {
  const kept = listWorkspaceMockPosts({ state, workspaceId })
    .filter((post) => keepsMockCalendarPost({ post, period, networks }))
    .sort((first, second) => {
      const byDate = Date.parse(first.scheduledAt ?? '') - Date.parse(second.scheduledAt ?? '');
      return byDate === 0
        ? getMockChangedAt({ seed: second, now }) - getMockChangedAt({ seed: first, now })
        : byDate;
    });
  return { items: kept.map((seed) => toMockPost({ seed, now, caller })) };
}
