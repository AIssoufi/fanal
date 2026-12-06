import { EVENT_STATUS_LABELS, NETWORKS } from '@fanal/ui';

import { CALENDAR_TEXTS } from '../constants/texts';
import type { CalendarEntry } from '../types';
import { capitalizeFirst, formatDayLabel } from './days';

/** Parameters of {@link formatSelectedDayTitle}. */
export interface FormatSelectedDayTitleParams {
  /** The day chosen, `YYYY-MM-DD`. */
  day: string;
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Writes the title of the posts of the day chosen on a tablet (TabletCalendar mockup).
 *
 * @param params The day chosen and the day it is.
 * @returns « Aujourd’hui, jeudi 3 décembre », « Samedi 5 décembre », or an empty text for a
 *   malformed day.
 * @example formatSelectedDayTitle({ day: '2026-12-05', today: '2026-12-03' })
 */
export function formatSelectedDayTitle({ day, today }: FormatSelectedDayTitleParams): string {
  const label = formatDayLabel(day);
  if (label === '') {
    return '';
  }
  const isToday = day === today;
  return isToday
    ? `${CALENDAR_TEXTS.today}${CALENDAR_TEXTS.todaySeparator}${label}`
    : capitalizeFirst(label);
}

/**
 * Writes the line under the title of a post of the day chosen: its state, then its networks.
 *
 * @param entry The post.
 * @returns « Programmée · LinkedIn », or « Brouillon » without a network.
 */
export function formatSelectedDayMeta(entry: Pick<CalendarEntry, 'status' | 'networks'>): string {
  const state = EVENT_STATUS_LABELS[entry.status];
  const names = entry.networks.map((network) => NETWORKS[network].name);
  if (names.length === 0) {
    return state;
  }
  return `${state}${CALENDAR_TEXTS.metaSeparator}${names.join(CALENDAR_TEXTS.listSeparator)}`;
}
