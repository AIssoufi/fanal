import { type CountLevel, NEAR_LIMIT_RATIO, NUMBER_LOCALE } from '../constants/characterCount';
import { type Network, NETWORKS } from '../constants/networks';
import { isNetwork } from './networks';

/** Largest share of the gauge, when the count reaches or passes the limit. */
const FULL_PERCENT = 100;

/** Formats the numbers of a count with the French grouping of thousands. */
const numberFormat = new Intl.NumberFormat(NUMBER_LOCALE);

/** Parameters of the helpers of a character count. */
export interface CharacterCountParams {
  /** Characters typed. A negative, decimal or non-number value counts as 0, rounded down. */
  count?: unknown;
  /** Most characters allowed. A value that is not a positive number means no limit. */
  limit?: unknown;
}

/** A count and a limit made safe to compute with. */
export interface SafeCharacterCount {
  /** Characters typed, a whole number from 0. */
  count: number;
  /** Most characters allowed, or `undefined` when there is no valid limit. */
  limit: number | undefined;
}

/**
 * Makes a count and a limit safe: a whole count from 0, and a positive limit or none.
 *
 * @param params The count and the limit, from any source.
 * @returns The safe count and limit.
 */
export function toSafeCharacterCount({ count, limit }: CharacterCountParams): SafeCharacterCount {
  const isValidCount = typeof count === 'number' && Number.isFinite(count) && count > 0;
  const isValidLimit = typeof limit === 'number' && Number.isFinite(limit) && limit > 0;
  return {
    count: isValidCount ? Math.floor(count) : 0,
    limit: isValidLimit ? limit : undefined,
  };
}

/**
 * Gives the level of a count: `near` past 90 % of the limit, `over` past the limit itself.
 *
 * @param params The count and the limit.
 * @returns `ok`, `near` or `over`; `ok` when there is no valid limit.
 * @example
 * getCountLevel({ count: 261, limit: 280 }); // 'near'
 */
export function getCountLevel(params: CharacterCountParams): CountLevel {
  const { count, limit } = toSafeCharacterCount(params);
  if (limit === undefined) {
    return 'ok';
  }
  if (count > limit) {
    return 'over';
  }
  return count > limit * NEAR_LIMIT_RATIO ? 'near' : 'ok';
}

/**
 * Gives the filled share of a gauge, capped at 100.
 *
 * @param params The count and the limit.
 * @returns A percentage from 0 to 100; 0 when there is no valid limit.
 */
export function getFillPercent(params: CharacterCountParams): number {
  const { count, limit } = toSafeCharacterCount(params);
  if (limit === undefined) {
    return 0;
  }
  return Math.min(count / limit, 1) * FULL_PERCENT;
}

/**
 * Writes a count against its limit, with the French grouping of thousands.
 *
 * @param params The count and the limit.
 * @returns "212 / 3 000", or the count alone when there is no valid limit.
 */
export function formatCount(params: CharacterCountParams): string {
  const { count, limit } = toSafeCharacterCount(params);
  const formattedCount = numberFormat.format(count);
  return limit === undefined ? formattedCount : `${formattedCount} / ${numberFormat.format(limit)}`;
}

/** Parameters of {@link getOverLimitSentence}. */
export interface OverLimitSentenceParams extends CharacterCountParams {
  /** Network whose limit the text passes. */
  network?: Network;
}

/**
 * Explains a count past its limit, in the words of the CharCounter README.
 *
 * @param params The count, the limit and the network.
 * @returns "Ce texte dépasse de 12 caractères la limite de X.", or `undefined` when the count is
 * within the limit or the network is unknown.
 */
export function getOverLimitSentence({
  network,
  ...countParams
}: OverLimitSentenceParams): string | undefined {
  const { count, limit } = toSafeCharacterCount(countParams);
  const isOverLimit = limit !== undefined && count > limit;
  if (!isOverLimit || !isNetwork(network)) {
    return undefined;
  }
  const overBy = count - limit;
  const amount = numberFormat.format(overBy);
  const unit = overBy === 1 ? 'caractère' : 'caractères';
  return `Ce texte dépasse de ${amount} ${unit} la limite de ${NETWORKS[network].name}.`;
}
