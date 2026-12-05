import { APP_LOCALE } from '../../../constants/locale';
import { PERCENT, RATE_DIGITS, RATE_SUFFIX, ZERO_RATE } from '../constants/formats';
import { STATS_TEXTS } from '../constants/texts';

/** Writes whole numbers as French does: "52 400". */
const countFormat = new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: 0 });

/** Writes a rate with one figure after the comma: "4,4". */
const rateFormat = new Intl.NumberFormat(APP_LOCALE, {
  minimumFractionDigits: RATE_DIGITS,
  maximumFractionDigits: RATE_DIGITS,
});

/** Tells whether French puts a count in the plural. */
const pluralRules = new Intl.PluralRules(APP_LOCALE);

/**
 * Tells whether a value counts something: a finite number of zero or more.
 *
 * @param value Any value.
 * @returns Whether it is a count.
 */
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/**
 * Writes a count of the Stats screen as the mockup does.
 *
 * @param value Count of the API, possibly missing or not a count.
 * @returns "52 400" with a narrow space between the thousands, "0" for a value that is not a
 *   count.
 */
export function formatCount(value: number | null | undefined): string {
  return countFormat.format(isCount(value) ? value : 0);
}

/** Parameters of {@link formatRate}. */
export interface FormatRateParams {
  /** Interactions of the period or of the network. */
  interactions: number | null | undefined;
  /** Impressions of the period or of the network. */
  impressions: number | null | undefined;
}

/**
 * Writes the interaction rate, interactions ÷ impressions, as the mockup does.
 *
 * @returns "4,4 %", or "0 %" without impression or for a value that is not a count.
 * @example formatRate({ interactions: 2310, impressions: 52_400 }) // '4,4 %'
 */
export function formatRate({ interactions, impressions }: FormatRateParams): string {
  const hasRate = isCount(interactions) && isCount(impressions) && impressions > 0;
  if (!hasRate) {
    return ZERO_RATE;
  }
  return `${rateFormat.format((interactions / impressions) * PERCENT)}${RATE_SUFFIX}`;
}

/**
 * Writes the interactions under a network on a phone, as the MobileStats mockup does.
 *
 * @param interactions Interactions of the network, possibly missing or not a count.
 * @returns "693 interactions", "1 interaction", or "0 interaction" for a value that is not a
 *   count.
 */
export function formatInteractionCount(interactions: number | null | undefined): string {
  const count = isCount(interactions) ? interactions : 0;
  const isSingular = pluralRules.select(count) === 'one';
  const noun = isSingular ? STATS_TEXTS.interactionCount : STATS_TEXTS.interactionsCount;
  return `${formatCount(count)} ${noun}`;
}

/**
 * Writes the line under the posts, with the number of accounts.
 *
 * @param accounts Accounts of the workspace, possibly missing or not a count.
 * @returns "sur 5 comptes", "sur 1 compte", or "sur 0 compte" for a value that is not a count.
 */
export function formatAccountsHint(accounts: number | null | undefined): string {
  const count = isCount(accounts) ? accounts : 0;
  const noun = pluralRules.select(count) === 'one' ? STATS_TEXTS.account : STATS_TEXTS.accounts;
  return `${STATS_TEXTS.accountsPrefix} ${formatCount(count)} ${noun}`;
}
