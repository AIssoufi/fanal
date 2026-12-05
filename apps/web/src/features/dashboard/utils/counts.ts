import type { AccountResponse, PostResponse, PostTargetResponse } from '../../../api/types';
import { toZonedDateTime } from '../../../utils/timeZones';
import { readConnectionState } from '../../accounts/utils/expiry';

/** Posts still to go out in the month. */
export interface ScheduledCount {
  /** Posts of the month whose status is « programmée ». */
  total: number;
  /** Those of them planned on the day it is for the user. */
  today: number;
}

/** Parameters of {@link countScheduledPosts}. */
export interface CountScheduledPostsParams {
  /** Posts of the month, as `GET /calendar` lists them; none when missing. */
  posts?: readonly PostResponse[] | null;
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user, whose clock tells the day of a post. */
  timeZone: string;
}

/**
 * Tells whether a post waits for its time to go out.
 *
 * @param post A post of the calendar.
 * @returns Whether its status is « programmée ».
 */
function isScheduled(post: PostResponse): boolean {
  return post.status === 'scheduled';
}

/**
 * Counts the posts of a month still to go out, and those of them planned today. A post already
 * published, waiting for a review or failed does not count.
 *
 * @param params The posts, the day and the time zone.
 * @returns The two counts.
 * @example countScheduledPosts({ posts, today: '2026-12-03', timeZone: 'Europe/Paris' })
 * // { total: 8, today: 2 }
 */
export function countScheduledPosts({
  posts,
  today,
  timeZone,
}: CountScheduledPostsParams): ScheduledCount {
  const scheduled = (posts ?? []).filter(isScheduled);
  const plannedToday = scheduled.filter(
    (post) => toZonedDateTime({ value: post.scheduled_at, timeZone })?.date === today,
  );
  return { total: scheduled.length, today: plannedToday.length };
}

/** Drafts of the workspace. */
export interface DraftCount {
  /** Drafts, and posts sent back by a review. */
  total: number;
  /** Those of them with a planned date. */
  dated: number;
}

/**
 * Tells whether a draft has a date to go out.
 *
 * @param post A draft.
 * @returns Whether its planned date is set.
 */
function hasPlannedDate(post: PostResponse): boolean {
  return typeof post.scheduled_at === 'string' && post.scheduled_at !== '';
}

/**
 * Counts the drafts of the workspace, and those of them with a planned date.
 *
 * @param posts The drafts, as `GET /posts` lists them with the statuses of the drafts; none when
 *   missing.
 * @returns The two counts.
 */
export function countDrafts(posts: readonly PostResponse[] | null | undefined): DraftCount {
  const drafts = posts ?? [];
  return { total: drafts.length, dated: drafts.filter(hasPlannedDate).length };
}

/** Publications of the previous month. */
export interface PublishedCount {
  /** Posts published, one per account, as the Stats screen counts them. */
  publications: number;
  /** Accounts that published them. */
  accounts: number;
}

/**
 * Tells whether a post went out on the network of an account.
 *
 * @param target An account of a post.
 * @returns Whether the network published the post.
 */
function isPublished(target: PostTargetResponse): boolean {
  return target.status === 'published';
}

/**
 * Counts the posts of a month published on their networks, one per account as the Stats screen
 * does, and the accounts that published them. A post failed on one account counts on the others.
 *
 * @param posts Posts planned in the month, as `GET /calendar` lists them; none when missing.
 * @returns The two counts.
 */
export function countPublished(posts: readonly PostResponse[] | null | undefined): PublishedCount {
  const targets = (posts ?? [])
    .flatMap((post) => (Array.isArray(post.targets) ? post.targets : []))
    .filter(isPublished);
  const accounts = new Set(targets.map((target) => target.account_id));
  return { publications: targets.length, accounts: accounts.size };
}

/** Social accounts of the workspace. */
export interface AccountCount {
  /** Accounts whose connection still works. */
  connected: number;
  /** Those of them whose connection ends within a week, to reconnect soon. */
  expiring: number;
}

/** Parameters of {@link countAccounts}. */
export interface CountAccountsParams {
  /** Accounts of the workspace, as `GET /accounts` lists them; none when missing. */
  accounts?: readonly AccountResponse[] | null;
  /** Current time. */
  now: Date;
  /** IANA time zone of the user, whose calendar counts the days left. */
  timeZone: string;
}

/**
 * Tells whether an account still belongs to the workspace.
 *
 * @param account An account of the list.
 * @returns Whether it was not disconnected.
 */
function isKept(account: AccountResponse): boolean {
  return account.status !== 'disconnected';
}

/**
 * Counts the accounts whose connection still works, and those of them to reconnect soon. An
 * expired account, or a disconnected one, does not count.
 *
 * @param params The accounts, the time and the time zone.
 * @returns The two counts.
 * @example countAccounts({ accounts, now: new Date('2026-12-03T07:00:00Z'), timeZone: 'Europe/Paris' })
 * // { connected: 5, expiring: 1 }
 */
export function countAccounts({ accounts, now, timeZone }: CountAccountsParams): AccountCount {
  const states = (accounts ?? [])
    .filter(isKept)
    .map((account) => readConnectionState({ account, now, timeZone }));
  return {
    connected: states.filter((state) => state.kind !== 'expired').length,
    expiring: states.filter((state) => state.kind === 'expiring').length,
  };
}
