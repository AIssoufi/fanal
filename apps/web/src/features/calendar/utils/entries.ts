import { type EventStatus, getUniqueNetworks, type Network, NETWORKS } from '@fanal/ui';

import type { PostResponse, PostStatus } from '../../../api/types';
import { namePost } from '../../../utils/posts';
import { toZonedDateTime } from '../../../utils/timeZones';
import { UPCOMING_LIMIT } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import type { CalendarCounts, CalendarEntry } from '../types';
import { capitalizeFirst, formatDayLabel } from './days';

/**
 * State that the calendar draws for each status of the API. A post to review, already dated and
 * waiting for its approval, shows as « À valider » (decisions of 6 December 2026); a post sent
 * back by a review shows as a draft.
 */
const CALENDAR_STATUSES: Readonly<Record<PostStatus, EventStatus>> = {
  draft: 'draft',
  pending_review: 'pending_review',
  changes_requested: 'draft',
  scheduled: 'scheduled',
  published: 'published',
  failed: 'failed',
};

/** Parameters of {@link toCalendarEntries}. */
export interface ToCalendarEntriesParams {
  /** Posts of the period, as `GET /calendar` answers them. */
  posts: readonly PostResponse[];
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Places the posts of a period on the clock of the user. A post without a readable date is left
 * out.
 *
 * @param params The posts and the time zone.
 * @returns One entry per post, in the order of the posts.
 */
export function toCalendarEntries({ posts, timeZone }: ToCalendarEntriesParams): CalendarEntry[] {
  return posts.flatMap((post) => {
    const zoned = toZonedDateTime({ value: post.scheduled_at, timeZone });
    if (!zoned) {
      return [];
    }
    return [
      {
        id: post.id,
        date: zoned.date,
        time: zoned.time,
        title: namePost(post),
        status: CALENDAR_STATUSES[post.status],
        networks: getUniqueNetworks(post.targets.map(({ network }) => network)),
        canMove: canMovePost(post),
      },
    ];
  });
}

/** Parameters of {@link keepVisibleNetworks}. */
export interface KeepVisibleNetworksParams {
  /** Entries of the calendar. */
  entries: readonly CalendarEntry[];
  /** Networks that the filters hide. */
  hidden: ReadonlySet<Network>;
}

/**
 * Applies the network filters, as the Calendar mockup does: each entry loses the badges of the
 * hidden networks, and an entry whose networks are all hidden leaves. An entry without any
 * account stays, since no filter names it.
 *
 * @param params The entries and the hidden networks.
 * @returns The entries left, with their visible networks.
 */
export function keepVisibleNetworks({
  entries,
  hidden,
}: KeepVisibleNetworksParams): CalendarEntry[] {
  return entries.flatMap((entry) => {
    const networks = entry.networks.filter((network) => !hidden.has(network));
    const isAllHidden = entry.networks.length > 0 && networks.length === 0;
    return isAllHidden ? [] : [{ ...entry, networks }];
  });
}

/**
 * Groups the entries by day, each day keeping their order.
 *
 * @param entries Entries of the calendar.
 * @returns The entries of each day, by `YYYY-MM-DD`.
 */
export function groupEntriesByDay(
  entries: readonly CalendarEntry[],
): ReadonlyMap<string, CalendarEntry[]> {
  const byDay = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);
  }
  return byDay;
}

/**
 * Counts the entries of the counters of the Calendar mockup: « Programmées », « À valider »,
 * « Brouillons » and « Publiées ». A post that waits for its review counts in « À valider » only;
 * a failed post counts in none of them, the mockup having no counter of its own.
 *
 * @param entries Entries of the month.
 * @returns The number of each.
 */
export function countEntries(entries: readonly CalendarEntry[]): CalendarCounts {
  const countOf = (status: EventStatus) =>
    entries.filter((entry) => entry.status === status).length;
  return {
    scheduled: countOf('scheduled'),
    pendingReview: countOf('pending_review'),
    draft: countOf('draft'),
    published: countOf('published'),
  };
}

/**
 * States of the posts that « À venir » leaves out, since they will not go out any more: the
 * published ones, as in the Calendar mockup, and the failed ones, which it does not draw.
 */
const SETTLED_STATUSES: ReadonlySet<EventStatus> = new Set(['published', 'failed']);

/** Parameters of {@link getUpcomingEntries}. */
export interface GetUpcomingEntriesParams {
  /** Entries of the month, the earliest first. */
  entries: readonly CalendarEntry[];
  /** Day that it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Lists « À venir », as the Calendar mockup does: the entries from today on that are still to
 * go out, neither published nor failed, the earliest first, six at most.
 *
 * @param params The entries and the day.
 * @returns The upcoming entries.
 */
export function getUpcomingEntries({ entries, today }: GetUpcomingEntriesParams): CalendarEntry[] {
  return entries
    .filter((entry) => {
      const isFromToday = entry.date >= today;
      return isFromToday && !SETTLED_STATUSES.has(entry.status);
    })
    .slice(0, UPCOMING_LIMIT);
}

/**
 * Writes a time as the calendar does, « 12 h 00 ».
 *
 * @param time The time, `HH:MM`.
 * @returns The time with « h » between the hours and the minutes.
 */
export function formatHour(time: string): string {
  return time.replace(':', ` ${CALENDAR_TEXTS.hour} `);
}

/**
 * Writes the moment of a post, as the detail of the week does: « Jeudi 3 décembre à 12 h 00 ».
 *
 * @param entry The post.
 * @returns Its day in full, then its time.
 */
export function formatEntryMoment(entry: Pick<CalendarEntry, 'date' | 'time'>): string {
  return `${capitalizeFirst(formatDayLabel(entry.date))} ${CALENDAR_TEXTS.at} ${formatHour(entry.time)}`;
}

/** Parameters of {@link getSelectedEntry}. */
export interface GetSelectedEntryParams {
  /** Posts of the week, the earliest first. */
  entries: readonly CalendarEntry[];
  /** Id of the post asked for, from the address. */
  selectedId?: string;
  /** Day and time it is on the clock of the user, `YYYY-MM-DD` and `HH:MM`. */
  now?: Pick<CalendarEntry, 'date' | 'time'>;
}

/**
 * Picks the post that the week details: the one asked for, or else the next one to go out, as
 * « Portrait de verrier » in the CalendarWeek mockup, or else the first one of the week.
 *
 * @param params The posts, the id asked for and the time it is.
 * @returns The post, or `undefined` for a week without a post.
 */
export function getSelectedEntry({
  entries,
  selectedId,
  now,
}: GetSelectedEntryParams): CalendarEntry | undefined {
  const asked = entries.find(({ id }) => id === selectedId);
  if (asked) {
    return asked;
  }
  const moment = now ? `${now.date}T${now.time}` : '';
  return entries.find(({ date, time }) => `${date}T${time}` >= moment) ?? entries[0];
}

/**
 * Writes the line under the title of an upcoming entry: its time, then its networks.
 *
 * @param entry Entry of « À venir ».
 * @returns « 12 h 00 · LinkedIn », or « 12 h 00 » without a network.
 */
export function formatUpcomingMeta(entry: Pick<CalendarEntry, 'time' | 'networks'>): string {
  const time = formatHour(entry.time);
  const names = entry.networks.map((network) => NETWORKS[network].name);
  if (names.length === 0) {
    return time;
  }
  return `${time}${CALENDAR_TEXTS.metaSeparator}${names.join(CALENDAR_TEXTS.listSeparator)}`;
}

/**
 * Tells whether the signed-in user may move a post, as the API decides it.
 *
 * @param post The post, whose `move` a bad answer may lack.
 * @returns `true` only when the API says so.
 */
export function canMovePost(post: Partial<Pick<PostResponse, 'move'>> | undefined): boolean {
  return post?.move?.allowed === true;
}
