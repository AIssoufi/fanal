import type { PostResponse } from '../../../api/types';
import { APP_LOCALE } from '../../../constants/locale';
import { toUsableTimeZone, toZonedDateTime } from '../../../utils/timeZones';
import { DAY_FORMAT, DAY_MONTH_FORMAT } from '../constants/dates';
import { MAX_LISTED_DAYS, UPCOMING_STATUSES } from '../constants/posts';
import { AFFECTED_POSTS_TEXTS } from '../constants/texts';
import type { ExpiringAccount } from '../types';
import { readDate } from './expiry';

/** Count of a single post, which takes the singular. */
const SINGLE_COUNT = 1;

/** Length of the year and the month at the start of a day `YYYY-MM-DD`. */
const MONTH_KEY_LENGTH = 7;

/** Day of the month that French writes as an ordinal, « 1er ». */
const FIRST_DAY = '1';

/** Parameters of {@link formatDay}. */
interface FormatDayParams {
  /** Format of the day, with or without its month. */
  format: Intl.DateTimeFormat;
  /** A time of the day. */
  date: Date;
}

/**
 * Writes a day of the month as French does, the first one as « 1er ».
 *
 * @param params The format and the date.
 * @returns Such as « 17 », « 31 décembre » or « 1er janvier ».
 */
function formatDay({ format, date }: FormatDayParams): string {
  return format
    .formatToParts(date)
    .map(({ type, value }) => {
      const isFirstDay = type === 'day' && value === FIRST_DAY;
      return isFirstDay ? AFFECTED_POSTS_TEXTS.firstDay : value;
    })
    .join('');
}

/** Parameters of {@link affectedFrom}. */
export interface AffectedFromParams {
  /** Account to reconnect, with its status and the end of its token. */
  account?: ExpiringAccount;
  /** Current time; an invalid date counts as now. */
  now?: Date;
}

/**
 * Gives the time from which an account no longer publishes: the end of its token while it is
 * still to come, now for an account that already expired.
 *
 * @param params The account and the current time.
 * @returns The time from which its posts would not go out.
 * @example
 *   affectedFrom({
 *     account: { status: 'connected', expires_at: '2026-12-08T07:00:00Z' },
 *     now: new Date('2026-12-03T07:00:00Z'),
 *   }); // 2026-12-08T07:00:00.000Z
 */
export function affectedFrom({ account, now = new Date() }: AffectedFromParams): Date {
  const current = Number.isNaN(now.getTime()) ? new Date() : now;
  if (account?.status === 'expired') {
    return current;
  }
  const end = readDate(account?.expires_at);
  const isEndToCome = end !== undefined && end.getTime() > current.getTime();
  return isEndToCome ? end : current;
}

/** Parameters of {@link isAffectedPost}. */
interface IsAffectedPostParams {
  /** Post of the workspace. */
  post: PostResponse;
  /** Id of the account to reconnect; none keeps no post. */
  accountId?: string;
  /** Time from which the account no longer publishes. */
  from: Date;
}

/**
 * Tells whether a post would not go out because an account expires: still to go out, on the
 * account, and planned at or after the time it no longer publishes.
 *
 * @param params The post, the account and the time.
 * @returns Whether the post is affected.
 */
function isAffectedPost({ post, accountId, from }: IsAffectedPostParams): boolean {
  const plannedAt = readDate(post.scheduled_at);
  const isPlannedAfter = plannedAt !== undefined && plannedAt.getTime() >= from.getTime();
  const isUpcoming = UPCOMING_STATUSES.includes(post.status);
  const isOnAccount = post.targets.some((target) => target.account_id === accountId);
  return isPlannedAfter && isUpcoming && isOnAccount;
}

/** Parameters of {@link findAffectedPosts}. */
export interface FindAffectedPostsParams {
  /** Posts of the workspace. */
  posts?: readonly PostResponse[];
  /** Id of the account to reconnect; none keeps no post. */
  accountId?: string;
  /** Time from which the account no longer publishes, from {@link affectedFrom}. */
  from: Date;
}

/**
 * Keeps the posts that would not go out because an account expires: the drafts, the posts in
 * review and the scheduled posts on the account, planned at or after the time it no longer
 * publishes.
 *
 * @param params The posts, the account and the time.
 * @returns The posts affected, the earliest planned first.
 */
export function findAffectedPosts({
  posts = [],
  accountId,
  from,
}: FindAffectedPostsParams): PostResponse[] {
  return posts
    .filter((post) => isAffectedPost({ post, accountId, from }))
    .sort(
      (first, second) =>
        (readDate(first.scheduled_at)?.getTime() ?? 0) -
        (readDate(second.scheduled_at)?.getTime() ?? 0),
    );
}

/** A day of the calendar of the user. */
interface CalendarDay {
  /** A time of the day. */
  date: Date;
  /** The day, `YYYY-MM-DD`. */
  key: string;
}

/** Parameters of {@link formatPlannedDays}. */
export interface FormatPlannedDaysParams {
  /** Planned dates, in ISO 8601; the missing and malformed ones are left out. */
  dates: readonly (string | null | undefined)[];
  /** IANA time zone of the user; Paris when missing or unknown. */
  timeZone?: string;
}

/**
 * Names the days of planned dates, on the calendar of the user, the month once for the days that
 * share it. More than {@link MAX_LISTED_DAYS} days take the first and the last.
 *
 * @param params The dates and the time zone.
 * @returns Such as « le 17 et le 31 décembre », « le 28 novembre et le 1er décembre » or « du 3
 *   décembre au 31 janvier »; empty without a date.
 * @example
 *   formatPlannedDays({ dates: ['2026-12-17T16:30:00Z', '2026-12-31T15:00:00Z'] }); // 'le 17 et le 31 décembre'
 */
export function formatPlannedDays({ dates, timeZone }: FormatPlannedDaysParams): string {
  const zone = toUsableTimeZone(timeZone);
  const days = new Map<string, CalendarDay>();
  for (const value of dates) {
    const date = readDate(value);
    const key = date && toZonedDateTime({ value: date.toISOString(), timeZone: zone })?.date;
    if (date && key) {
      days.set(key, { date, key });
    }
  }
  const sorted = [...days.values()].sort((first, second) => first.key.localeCompare(second.key));
  const dayMonth = new Intl.DateTimeFormat(APP_LOCALE, { ...DAY_MONTH_FORMAT, timeZone: zone });
  const dayAlone = new Intl.DateTimeFormat(APP_LOCALE, { ...DAY_FORMAT, timeZone: zone });
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) {
    return '';
  }
  if (sorted.length > MAX_LISTED_DAYS) {
    const { from, to } = AFFECTED_POSTS_TEXTS;
    const start = formatDay({ format: dayMonth, date: first.date });
    return `${from} ${start} ${to} ${formatDay({ format: dayMonth, date: last.date })}`;
  }
  const items = sorted.map((day, index) => {
    const next = sorted[index + 1];
    const isMonthShared =
      next?.key.slice(0, MONTH_KEY_LENGTH) === day.key.slice(0, MONTH_KEY_LENGTH);
    const format = isMonthShared ? dayAlone : dayMonth;
    return `${AFFECTED_POSTS_TEXTS.the} ${formatDay({ format, date: day.date })}`;
  });
  return new Intl.ListFormat(APP_LOCALE, { type: 'conjunction' }).format(items);
}

/** Parameters of {@link formatAffectedPosts}. */
export interface FormatAffectedPostsParams {
  /** Posts affected, from {@link findAffectedPosts}. */
  posts?: readonly PostResponse[];
  /** IANA time zone of the user; Paris when missing or unknown. */
  timeZone?: string;
  /**
   * Whether the account already expired: its posts then wait for a reconnection, rather than
   * for an expiry to come.
   *
   * @default false
   */
  isExpired?: boolean;
}

/**
 * Tells the posts that an expiry stops, under « Publications concernées » of the Reconnect
 * dialog: how many, of which kind, and on which days.
 *
 * @param params The posts, the time zone and whether the account expired.
 * @returns Such as « 2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas
 *   être publiés si la connexion expire. », or `undefined` without a post.
 * @example formatAffectedPosts({ posts: [draft] }) // '1 brouillon prévu sur ce compte, le 17 décembre, ne pourra pas être publié si la connexion expire.'
 */
export function formatAffectedPosts({
  posts = [],
  timeZone,
  isExpired = false,
}: FormatAffectedPostsParams): string | undefined {
  if (posts.length === 0) {
    return undefined;
  }
  const isDraftsOnly = posts.every((post) => post.status === 'draft');
  const words = isDraftsOnly ? AFFECTED_POSTS_TEXTS.drafts : AFFECTED_POSTS_TEXTS.posts;
  const isSingle = posts.length === SINGLE_COUNT;
  const planned = isSingle ? words.one : words.other;
  const published = isSingle ? words.publishedOne : words.publishedOther;
  const cannot = isSingle ? AFFECTED_POSTS_TEXTS.cannotOne : AFFECTED_POSTS_TEXTS.cannotOther;
  const end = isExpired ? AFFECTED_POSTS_TEXTS.untilReconnected : AFFECTED_POSTS_TEXTS.ifExpires;
  const days = formatPlannedDays({ dates: posts.map((post) => post.scheduled_at), timeZone });
  const count = `${String(posts.length)} ${planned} ${AFFECTED_POSTS_TEXTS.onAccount}`;
  return `${count}, ${days}, ${cannot} ${published} ${end}.`;
}
