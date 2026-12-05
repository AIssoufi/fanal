import { NETWORKS, PILL_STATUS_LABELS } from '@fanal/ui';

import type { PostResponse } from '../../../api/types';
import { toCalendarEntries } from '../../calendar/utils/entries';
import { formatCount } from '../../stats/utils/figures';
import { DASHBOARD_TEXTS } from '../constants/texts';
import type { DashboardPost } from '../types';

/** Rules of the plural in French, which writes 0 and 1 in the singular. */
const pluralRules = new Intl.PluralRules('fr-FR');

/** Parameters of {@link toDashboardPosts}. */
export interface ToDashboardPostsParams {
  /** Posts of the period, as `GET /calendar` lists them; none when missing. */
  posts?: readonly PostResponse[] | null;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Places the posts of a period on the clock of the user, as the calendar does, keeping the state
 * that the API gives each one. A post without a readable date is left out.
 *
 * @param params The posts and the time zone.
 * @returns One post per post of the period, in their order.
 */
export function toDashboardPosts({ posts, timeZone }: ToDashboardPostsParams): DashboardPost[] {
  const list = posts ?? [];
  const statuses = new Map(list.map((post) => [post.id, post.status]));
  return toCalendarEntries({ posts: list, timeZone }).flatMap((entry) => {
    const status = statuses.get(entry.id);
    return status === undefined ? [] : [{ ...entry, status }];
  });
}

/** Parameters of {@link getTodayPosts}. */
export interface GetTodayPostsParams {
  /** Posts of the week. */
  posts: readonly DashboardPost[];
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Keeps the posts of « Aujourd’hui »: those planned today still to go out, as the figure « dont 2
 * aujourd’hui » counts them.
 *
 * @param params The posts of the week and the day.
 * @returns The scheduled posts of the day, in their order.
 */
export function getTodayPosts({ posts, today }: GetTodayPostsParams): DashboardPost[] {
  return posts.filter((post) => post.date === today && post.status === 'scheduled');
}

/**
 * Writes the number of posts of « Aujourd’hui », on the right of its title.
 *
 * @param count Posts of the day, possibly not a count.
 * @returns « 2 publications programmées », « 1 publication programmée », or « Aucune publication
 *   programmée » for none or a value that is not a count.
 */
export function formatScheduledCount(count: number): string {
  const hasPosts = Number.isInteger(count) && count > 0;
  if (!hasPosts) {
    return DASHBOARD_TEXTS.noScheduledPost;
  }
  const isSingular = pluralRules.select(count) === 'one';
  const noun = isSingular ? DASHBOARD_TEXTS.scheduledPost : DASHBOARD_TEXTS.scheduledPosts;
  return `${formatCount(count)} ${noun}`;
}

/**
 * Writes the line under the title of a post of « Aujourd’hui »: its networks, then its state.
 *
 * @param post The post.
 * @returns « LinkedIn · Programmée », « Facebook, X · Programmée », or the state alone without a
 *   network.
 */
export function formatTodayMeta(post: Pick<DashboardPost, 'networks' | 'status'>): string {
  const state = PILL_STATUS_LABELS[post.status];
  const names = formatNetworkNames(post);
  if (names === '') {
    return state;
  }
  return `${names}${DASHBOARD_TEXTS.metaSeparator}${state}`;
}

/**
 * Writes the networks of a post, as a post of today shows them on a tablet or a phone.
 *
 * @param post The post.
 * @returns « TikTok, X », or an empty text without networks.
 */
export function formatNetworkNames(post: Pick<DashboardPost, 'networks'>): string {
  return post.networks.map((network) => NETWORKS[network].name).join(DASHBOARD_TEXTS.listSeparator);
}
