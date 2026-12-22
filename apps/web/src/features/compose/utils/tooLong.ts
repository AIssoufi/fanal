import { isNetwork, NETWORKS } from '@fanal/ui';

import { APP_LOCALE } from '../../../constants/locale';
import type { Network, ProblemIssue } from '../../../api/types';
import { PUBLISH_ISSUE_TEXTS } from '../constants/texts';

/** How far a text passes the limit of a network. */
export interface TextExcess {
  /** Network whose limit the text passes. */
  network: Network;
  /** Characters beyond that limit, 1 or more. */
  excess: number;
}

/** Writer of the numbers of a too long text, "1 921" as the counters write them. */
const numberFormat = new Intl.NumberFormat(APP_LOCALE);

/** Writer of a list of networks, « LinkedIn, TikTok et X ». */
const listFormat = new Intl.ListFormat(APP_LOCALE, { type: 'conjunction' });

/**
 * Tells whether a value counts characters beyond a limit: a whole number of 1 or more.
 *
 * @param value Any value, such as the `excess` of a refusal of the API.
 * @returns Whether it is a positive whole number.
 */
function isExcess(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/**
 * Writes the message of a text too long for the networks of a post, as `docs/maquettes/textes.md`
 * validates it: for one network, what to remove; for several, to shorten it. Both offer a thread.
 *
 * @param excesses How far the text passes the limit of each network, in the order to name them;
 *   a network named twice counts once, its first excess.
 * @returns « Texte trop long pour X : retirez 12 caractères ou découpez-le en fil. », « Texte
 *   trop long pour LinkedIn et X : raccourcissez-le ou découpez-le en fil. », or the message that
 *   names no network without an excess.
 *
 * @example
 * formatTooLongText([{ network: 'x', excess: 1 }]);
 * // 'Texte trop long pour X : retirez 1 caractère ou découpez-le en fil.'
 */
export function formatTooLongText(excesses: readonly TextExcess[]): string {
  const known = excesses.filter(({ network, excess }) => isNetwork(network) && isExcess(excess));
  const networks = [...new Set(known.map(({ network }) => network))];
  const [first] = known;
  if (!first) {
    return PUBLISH_ISSUE_TEXTS.tooLongGeneric;
  }
  const names = listFormat.format(networks.map((network) => NETWORKS[network].name));
  const start = `${PUBLISH_ISSUE_TEXTS.tooLongStart} ${names}\u00a0:`;
  if (networks.length > 1) {
    return `${start} ${PUBLISH_ISSUE_TEXTS.tooLongShorten} ${PUBLISH_ISSUE_TEXTS.tooLongEnd}`;
  }
  const unit =
    first.excess === 1 ? PUBLISH_ISSUE_TEXTS.oneCharacter : PUBLISH_ISSUE_TEXTS.manyCharacters;
  const removal = `${PUBLISH_ISSUE_TEXTS.tooLongRemove} ${numberFormat.format(first.excess)} ${unit}`;
  return `${start} ${removal} ${PUBLISH_ISSUE_TEXTS.tooLongEnd}`;
}

/**
 * Reads the network and the excess of a `too_long` refusal of the API.
 *
 * @param issue Issue of the problem details; its `network` and `excess` may be missing or wrong.
 * @returns The excess, or `undefined` when the issue names no known network or no excess.
 */
export function readApiTextExcess(issue: ProblemIssue): TextExcess | undefined {
  const { network, excess } = issue;
  const isReadable = isNetwork(network) && isExcess(excess);
  return isReadable ? { network, excess } : undefined;
}
