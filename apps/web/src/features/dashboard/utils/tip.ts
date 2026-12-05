import { addDays, formatDayAndMonth } from '../../calendar/utils/days';
import { parseDateField } from '../../../utils/timeZones';
import { SATURDAY, TIP_SATURDAY_HORIZON_DAYS } from '../constants/dates';
import { DASHBOARD_TEXTS } from '../constants/texts';
import type { DashboardPost } from '../types';

/** Days of a weekend, Saturday and Sunday. */
const WEEKEND_DAYS = 2;

/**
 * Tells whether a day is a Saturday.
 *
 * @param day The day, `YYYY-MM-DD`.
 * @returns Whether it is a Saturday; `false` for a malformed day.
 */
function isSaturday(day: string): boolean {
  return parseDateField(day)?.getUTCDay() === SATURDAY;
}

/** Parameters of {@link findQuietWeekend}. */
export interface FindQuietWeekendParams {
  /** Posts of the coming days, on the clock of the user. */
  posts: readonly DashboardPost[];
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Finds the first weekend of the next two weeks without any scheduled post, the subject of the
 * tip of the dashboard. A weekend whose Saturday is today or past is not a weekend to come.
 *
 * @param params The posts of the coming days and the day.
 * @returns The Saturday of that weekend, `YYYY-MM-DD`, or `undefined` when each one has a post or
 *   for a malformed day.
 * @example findQuietWeekend({ posts, today: '2026-12-03' }) // '2026-12-12'
 */
export function findQuietWeekend({ posts, today }: FindQuietWeekendParams): string | undefined {
  const scheduledDays = new Set(
    posts.filter((post) => post.status === 'scheduled').map((post) => post.date),
  );
  for (let offset = 1; offset <= TIP_SATURDAY_HORIZON_DAYS; offset += 1) {
    const saturday = addDays({ day: today, days: offset });
    if (saturday === undefined) {
      return undefined;
    }
    if (!isSaturday(saturday)) {
      continue;
    }
    const weekend = Array.from({ length: WEEKEND_DAYS }, (_, index) =>
      addDays({ day: saturday, days: index }),
    );
    const isQuiet = weekend.every((day) => day !== undefined && !scheduledDays.has(day));
    if (isQuiet) {
      return saturday;
    }
  }
  return undefined;
}

/** Parameters of {@link formatTip}. */
export interface FormatTipParams {
  /** Saturday of the weekend without a post, `YYYY-MM-DD`. */
  saturday: string;
  /** Whether the workspace has a working TikTok account, for a short video. */
  hasTikTok: boolean;
}

/**
 * Writes the tip of the dashboard about a weekend without a post.
 *
 * @param params The weekend and whether the workspace has a TikTok account.
 * @returns « Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur
 *   TikTok le samedi garderait le fil actif. », or an empty text for a malformed day.
 */
export function formatTip({ saturday, hasTikTok }: FormatTipParams): string {
  const day = formatDayAndMonth(saturday);
  if (day === '') {
    return '';
  }
  const advice = hasTikTok ? DASHBOARD_TEXTS.tikTokTip : DASHBOARD_TEXTS.saturdayTip;
  return `${DASHBOARD_TEXTS.quietWeekend} ${day}. ${advice}`;
}
