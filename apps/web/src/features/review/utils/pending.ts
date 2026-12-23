import { NETWORKS } from '@fanal/ui';

import type { PostResponse, PostTargetResponse } from '../../../api/types';
import { nameMember } from '../../../utils/names';
import { PENDING_TEXTS, REVIEW_DATE_TEXTS, REVIEW_TEXTS } from '../constants/texts';
import { formatPlannedDay } from './dates';

/**
 * Count written in the singular: one post to review, or one account, which a post names by its
 * network rather than counts.
 */
const SINGULAR_COUNT = 1;

/**
 * Writes how many posts wait for a review, as the « À valider » card of the Dashboard mockup does.
 *
 * @param count Number of posts.
 * @returns "Aucune", "1 publication" or "2 publications"; "Aucune" for a count that is not one.
 * @example formatPendingCount(2) // "2 publications"
 */
export function formatPendingCount(count: number): string {
  const isCount = Number.isInteger(count) && count > 0;
  if (!isCount) {
    return PENDING_TEXTS.none;
  }
  const noun = count === SINGULAR_COUNT ? PENDING_TEXTS.post : PENDING_TEXTS.posts;
  return `${String(count)} ${noun}`;
}

/**
 * Writes where a post goes out: the network of its only account, or how many accounts it has.
 *
 * @param targets Accounts of the post.
 * @returns "YouTube", "3 comptes", or an empty text without account.
 * @example formatPendingAccounts(post.targets) // "3 comptes"
 */
export function formatPendingAccounts(targets: readonly PostTargetResponse[]): string {
  const [first] = targets;
  if (!first) {
    return '';
  }
  if (targets.length === SINGULAR_COUNT) {
    return NETWORKS[first.network].name;
  }
  return `${String(targets.length)} ${PENDING_TEXTS.accounts}`;
}

/** Parameters of {@link formatPendingLine}. */
export interface PendingLineParams {
  /** Post that waits for a review. */
  post?: PostResponse;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/**
 * Writes the line under the name of a post to review, as the Dashboard mockup does: its author,
 * then when and where it goes out. A part that the post lacks is left out.
 *
 * @param params The post, the time zone and the time of the display.
 * @returns "Hugo Martin · prévue le 10 déc. sur 3 comptes", "Hugo Martin · prévue le 12 déc. sur
 *   YouTube", or what is known of it; « Un ancien membre » once the author deleted their account.
 * @example formatPendingLine({ post, timeZone: 'Europe/Paris', now: Date.now() })
 */
export function formatPendingLine({ post, timeZone, now }: PendingLineParams): string {
  const author = post ? nameMember(post.author?.name) : '';
  const day = formatPlannedDay({ value: post?.scheduled_at, timeZone, now });
  const accounts = formatPendingAccounts(post?.targets ?? []);
  const plannedOn =
    day === undefined ? '' : `${REVIEW_TEXTS.planned} ${REVIEW_DATE_TEXTS.on} ${day}`;
  const isPlannedOnAccounts = plannedOn !== '' && accounts !== '';
  const where = isPlannedOnAccounts ? `${PENDING_TEXTS.on} ${accounts}` : accounts;
  const plan = [plannedOn, where].filter(Boolean).join(' ');
  return [author, plan].filter(Boolean).join(' · ');
}

/**
 * Writes the line under the name of a post to review on a tablet or a phone, shorter than
 * {@link formatPendingLine}, as the TabletHome and MobileHome mockups do.
 *
 * @param params The post, the time zone and the time.
 * @returns « Hugo Martin · 10 déc. · 3 comptes », or what is known of it; « Un ancien membre » once
 *   the author deleted their account.
 * @example formatCompactPendingLine({ post, timeZone: 'Europe/Paris', now: Date.now() })
 */
export function formatCompactPendingLine({ post, timeZone, now }: PendingLineParams): string {
  const author = post ? nameMember(post.author?.name) : '';
  const day = formatPlannedDay({ value: post?.scheduled_at, timeZone, now }) ?? '';
  const accounts = formatPendingAccounts(post?.targets ?? []);
  return [author, day, accounts].filter(Boolean).join(' · ');
}
