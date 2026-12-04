import { NETWORKS } from '@fanal/ui';

import type { Network, PostResponse, PostStatus, PostTargetResponse } from '../../../api/types';
import { toZonedDateTime } from '../../../utils/timeZones';
import {
  MIN_SUMMED_ATTEMPTS,
  POST_START_ELLIPSIS,
  POST_START_LENGTH,
  TRAILING_PUNCTUATION,
} from '../constants/failedPost';
import { FAILED_POST_TEXTS, SUMMARY_TEXTS } from '../constants/texts';
import { getNetworksOf } from './accounts';
import { formatScheduleDay, formatScheduleHour } from './schedule';

/** State of the failure screen: failed, sent again until the queue settles it, or online. */
export type FailureScreenState = 'failed' | 'sendingAgain' | 'online';

/**
 * Tells the state of the failure screen from the status of its post.
 *
 * @param status Status of the post.
 * @returns `online` once published, `sendingAgain` while scheduled after « Réessayer tel quel »,
 *   `failed` otherwise.
 */
export function getFailureScreenState(status: PostStatus): FailureScreenState {
  if (status === 'published') {
    return 'online';
  }
  return status === 'scheduled' ? 'sendingAgain' : 'failed';
}

/**
 * Writes the names of networks as a French list, as the e-mail of a failure does.
 *
 * @param networks Networks, in their order.
 * @returns "X", "Facebook et X", "Facebook, LinkedIn et X", or an empty string without one.
 * @example listNetworkNames(['facebook', 'linkedin', 'x']) // "Facebook, LinkedIn et X"
 */
export function listNetworkNames(networks: readonly Network[]): string {
  const names = networks.map((network) => NETWORKS[network].name);
  const last = names.pop();
  if (last === undefined) {
    return '';
  }
  if (names.length === 0) {
    return last;
  }
  return `${names.join(FAILED_POST_TEXTS.listSeparator)} ${FAILED_POST_TEXTS.and} ${last}`;
}

/** Parameters of {@link namePost}. */
export interface NamePostParams {
  /** Title of the post, possibly empty. */
  title: string | null;
  /** Text of the post. */
  body: string;
}

/**
 * Names a post as its e-mail of failure does: its title, or else the first 50 characters of its
 * text, cut between two words.
 *
 * @param params The title and the text.
 * @returns "Ouverture du week-end", or "Nos nouvelles suspensions en verre soufflé…".
 * @example namePost({ title: null, body: 'Arrivage jeudi.' }) // "Arrivage jeudi."
 */
export function namePost({ title, body }: NamePostParams): string {
  const trimmedTitle = title?.trim() ?? '';
  if (trimmedTitle !== '') {
    return trimmedTitle;
  }
  const text = body.split(/\s+/u).filter(Boolean).join(' ');
  if (text.length <= POST_START_LENGTH) {
    return text;
  }
  // One character more tells whether the last word ends at the limit.
  const cut = text.slice(0, POST_START_LENGTH + 1);
  const lastBreak = cut.lastIndexOf(' ');
  const start = lastBreak > 0 ? cut.slice(0, lastBreak) : cut.slice(0, POST_START_LENGTH);
  return `${start.replace(TRAILING_PUNCTUATION, '')}${POST_START_ELLIPSIS}`;
}

/** Parameters of {@link formatPostLine}. */
export interface FormatPostLineParams {
  /** Post of the screen. */
  post: Pick<PostResponse, 'title' | 'body' | 'scheduled_at'>;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Writes the line under the title of the failure screen: the name of the post, then its planned
 * date on the clock of the user.
 *
 * @param params The post and the time zone.
 * @returns "« Ouverture du week-end » · samedi 5 décembre à 10 h 00", without the date for a
 *   post without one.
 */
export function formatPostLine({ post, timeZone }: FormatPostLineParams): string {
  const name = `« ${namePost(post)} »`;
  const zoned = toZonedDateTime({ value: post.scheduled_at, timeZone });
  const day = zoned ? formatScheduleDay(zoned.date) : undefined;
  const hour = zoned ? formatScheduleHour(zoned.time) : undefined;
  const hasMoment = day !== undefined && hour !== undefined;
  return hasMoment ? `${name} · ${day} ${SUMMARY_TEXTS.hour} ${hour}` : name;
}

/**
 * Writes the badge of a failure: on how many networks the post did not go out.
 *
 * @param count Networks that refused the post.
 * @returns "Échec sur 1 réseau", or "Échec sur 2 réseaux".
 */
export function formatFailureBadge(count: number): string {
  const noun = count > 1 ? FAILED_POST_TEXTS.networks : FAILED_POST_TEXTS.network;
  return `${FAILED_POST_TEXTS.failedOn} ${String(count)} ${noun}`;
}

/**
 * Tells whether the post has not gone out on an account yet: failed, or tried again.
 *
 * @param target How the publishing went on the account.
 * @returns Whether it is not published.
 */
export function isUnpublishedTarget(target: Pick<PostTargetResponse, 'status'>): boolean {
  return target.status !== 'published';
}

/**
 * Lists the networks that the post has not gone out on yet, in the order of the design system.
 *
 * @param targets Accounts of the post.
 * @returns Their networks, each once.
 */
export function getUnpublishedNetworks(
  targets: readonly Pick<PostTargetResponse, 'network' | 'status'>[],
): Network[] {
  return getNetworksOf(targets.filter(isUnpublishedTarget));
}

/** Parameters of {@link formatClockHour}. */
export interface FormatClockHourParams {
  /** Moment in UTC, as the API gives it, possibly missing. */
  value: string | null | undefined;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Writes the time of a moment on the clock of the user, as the mockups do.
 *
 * @param params The moment and the time zone.
 * @returns "10 h 00", or `undefined` for a missing or malformed moment.
 */
export function formatClockHour({ value, timeZone }: FormatClockHourParams): string | undefined {
  const zoned = toZonedDateTime({ value, timeZone });
  return zoned ? formatScheduleHour(zoned.time) : undefined;
}

/** Parameters of {@link formatTargetMeta}. */
export interface FormatTargetMetaParams {
  /** How the publishing went on the account. */
  target: PostTargetResponse;
  /** Whether it went out since the screen opened, after « Réessayer tel quel ». */
  isJustPublished: boolean;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Writes the line under the name of an account on the failure screen.
 *
 * @param params The account, whether it just went out, and the time zone.
 * @returns "Publiée à 10 h 00", "Publiée à l’instant", "5 tentatives, dernière à 10 h 21",
 *   "Nouvel essai en cours", or `undefined` when nothing is known.
 */
export function formatTargetMeta({
  target,
  isJustPublished,
  timeZone,
}: FormatTargetMetaParams): string | undefined {
  if (target.status === 'pending') {
    return FAILED_POST_TEXTS.sendingAgain;
  }
  if (target.status === 'published') {
    if (isJustPublished) {
      return FAILED_POST_TEXTS.publishedNow;
    }
    const hour = formatClockHour({ value: target.published_at, timeZone });
    return hour === undefined ? undefined : `${FAILED_POST_TEXTS.publishedAt} ${hour}`;
  }
  const last = formatClockHour({ value: target.last_attempt_at, timeZone });
  const hasTries = target.attempts > 0 && last !== undefined;
  if (!hasTries) {
    return undefined;
  }
  if (target.attempts === 1) {
    return `1 ${FAILED_POST_TEXTS.attempt} ${FAILED_POST_TEXTS.at} ${last}`;
  }
  return `${String(target.attempts)} ${FAILED_POST_TEXTS.attempts}, ${FAILED_POST_TEXTS.lastAttemptAt} ${last}`;
}

/** Parameters of {@link formatTriesSummary}. */
export interface FormatTriesSummaryParams {
  /** Accounts of the post. */
  targets: readonly PostTargetResponse[];
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Sums up the tries of the failed accounts under their list: the most tries of one account,
 * from the first try to the last.
 *
 * @param params The accounts and the time zone.
 * @returns "Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, puis s’est arrêté pour éviter un
 *   envoi en double.", or `undefined` without a failed account tried twice at known times.
 */
export function formatTriesSummary({
  targets,
  timeZone,
}: FormatTriesSummaryParams): string | undefined {
  const failed = targets.filter(({ status }) => status === 'failed');
  const attempts = Math.max(0, ...failed.map((target) => target.attempts));
  const firsts = failed.flatMap(({ first_attempt_at }) => first_attempt_at ?? []).sort();
  const lasts = failed.flatMap(({ last_attempt_at }) => last_attempt_at ?? []).sort();
  const first = formatClockHour({ value: firsts[0], timeZone });
  const last = formatClockHour({ value: lasts.at(-1), timeZone });
  const isSummable = attempts >= MIN_SUMMED_ATTEMPTS && first !== undefined && last !== undefined;
  if (!isSummable) {
    return undefined;
  }
  const { triesStart, attempts: noun, between, and, triesEnd } = FAILED_POST_TEXTS;
  return `${triesStart} ${String(attempts)} ${noun} ${between} ${first} ${and} ${last}${triesEnd}`;
}
