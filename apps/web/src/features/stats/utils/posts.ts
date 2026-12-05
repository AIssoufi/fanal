import { isNetwork, NETWORKS } from '@fanal/ui';

import { FIRST_DAY_OF_MONTH, FIRST_DAY_ORDINAL } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { TOP_POST_DATE_FORMAT } from '../constants/formats';
import { STATS_TEXTS } from '../constants/texts';

/** Blanks of a text, which the name of a post squeezes. */
const BLANKS = /\s+/gu;

/** Title and text of a post, either possibly missing. */
export interface TopPostText {
  /** Title of the post, which only the team sees. */
  title?: string | null;
  /** Text of the post. */
  body?: string | null;
}

/**
 * Names a top post as the mockup does: its title, or its text for a post without title, since
 * the title is optional.
 *
 * @param post Post of the API, possibly missing.
 * @returns The title, the text on one line, or "Sans titre" when both are blank.
 */
export function getTopPostName(post: TopPostText | undefined): string {
  const title = post?.title?.trim() ?? '';
  if (title !== '') {
    return title;
  }
  const body = post?.body?.replace(BLANKS, ' ').trim() ?? '';
  return body === '' ? STATS_TEXTS.untitled : body;
}

/** Parameters of {@link formatTopPostDetails}. */
export interface FormatTopPostDetailsParams {
  /** Network of the account that published the post. */
  network: string | null | undefined;
  /** When the account published it, in UTC. */
  publishedAt: string | null | undefined;
  /** IANA time zone of the user, which `Intl` knows. */
  timeZone: string;
}

/**
 * Writes the line under a top post: its network and its day, in the time zone of the user.
 *
 * @returns "LinkedIn · 1er déc.", or only the part that is known.
 * @example
 *   formatTopPostDetails({ network: 'linkedin', publishedAt: '2026-12-01T08:30:00Z', timeZone })
 *   // 'LinkedIn · 1er déc.'
 */
export function formatTopPostDetails({
  network,
  publishedAt,
  timeZone,
}: FormatTopPostDetailsParams): string {
  const name = isNetwork(network) ? NETWORKS[network].name : undefined;
  const date = publishedAt ? new Date(publishedAt) : undefined;
  const isDate = date !== undefined && !Number.isNaN(date.getTime());
  let day: string | undefined;
  if (isDate) {
    const format = new Intl.DateTimeFormat(APP_LOCALE, { ...TOP_POST_DATE_FORMAT, timeZone });
    day = format
      .formatToParts(date)
      .map(({ type, value }) =>
        type === 'day' && value === FIRST_DAY_OF_MONTH ? FIRST_DAY_ORDINAL : value,
      )
      .join('');
  }
  return [name, day].filter(Boolean).join(STATS_TEXTS.separator);
}
