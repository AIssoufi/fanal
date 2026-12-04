import {
  getUniqueNetworks,
  type Network,
  NETWORKS,
  type PostStatus as EventStatus,
} from '@fanal/ui';

import type { PostResponse, PostStatus } from '../../../api/types';
import { namePost } from '../../../utils/posts';
import { toZonedDateTime } from '../../../utils/timeZones';
import { UPCOMING_LIMIT } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import type { CalendarCounts, CalendarEntry } from '../types';

/**
 * State that the calendar draws for each status of the API. A post to review, already dated and
 * waiting for its approval, shows as scheduled, as « Nouvelles suspensions » of the mockup; a post
 * sent back by a review shows as a draft.
 */
const EVENT_STATUSES: Readonly<Record<PostStatus, EventStatus>> = {
  draft: 'draft',
  pending_review: 'scheduled',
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
        status: EVENT_STATUSES[post.status],
        networks: getUniqueNetworks(post.targets.map(({ network }) => network)),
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
 * Counts the entries of the counters: « Programmées », « Brouillons » and « Publiées ». A failed
 * post counts in none of them.
 *
 * @param entries Entries of the month.
 * @returns The number of each.
 */
export function countEntries(entries: readonly CalendarEntry[]): CalendarCounts {
  const countOf = (status: EventStatus) =>
    entries.filter((entry) => entry.status === status).length;
  return {
    scheduled: countOf('scheduled'),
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
 * Writes the line under the title of an upcoming entry: its time, then its networks.
 *
 * @param entry Entry of « À venir ».
 * @returns « 12 h 00 · LinkedIn », or « 12 h 00 » without a network.
 */
export function formatUpcomingMeta(entry: Pick<CalendarEntry, 'time' | 'networks'>): string {
  const time = entry.time.replace(':', ` ${CALENDAR_TEXTS.hour} `);
  const names = entry.networks.map((network) => NETWORKS[network].name);
  if (names.length === 0) {
    return time;
  }
  return `${time}${CALENDAR_TEXTS.metaSeparator}${names.join(CALENDAR_TEXTS.listSeparator)}`;
}
