import type { ChartBarResponse, StatsGranularity } from '../../../api/types';
import { MS_PER_DAY } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { DAYS_PER_WEEK, ISO_WEEK_THURSDAY, SUNDAY, WEEKDAY_FORMAT } from '../constants/formats';
import { STATS_TEXTS } from '../constants/texts';
import type { StatsPeriodOption } from '../types';
import { formatCount } from './figures';

/** Writes a weekday under the chart: "ven.". */
const weekdayFormat = new Intl.DateTimeFormat(APP_LOCALE, WEEKDAY_FORMAT);

/**
 * Reads a day of the API, at midnight in UTC.
 *
 * @param day Day in ISO 8601, possibly missing or malformed.
 * @returns The day, or `undefined` for a value that is not one.
 */
function parseDay(day: string | null | undefined): Date | undefined {
  if (!day) {
    return undefined;
  }
  const date = new Date(day);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Gives the number of the ISO week of a day: weeks from Monday, the first one holding the first
 * Thursday of the year.
 *
 * @param day Day in ISO 8601, possibly missing or malformed.
 * @returns From 1 to 53, or `undefined` for a value that is not a day.
 * @example getIsoWeek('2026-11-03') // 45
 */
export function getIsoWeek(day: string | null | undefined): number | undefined {
  const date = parseDay(day);
  if (!date) {
    return undefined;
  }
  const weekday = date.getUTCDay() === SUNDAY ? DAYS_PER_WEEK : date.getUTCDay();
  const thursday = new Date(date.getTime() + (ISO_WEEK_THURSDAY - weekday) * MS_PER_DAY);
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.floor((thursday.getTime() - yearStart) / MS_PER_DAY / DAYS_PER_WEEK) + 1;
}

/** Parameters of {@link formatBarLabel}. */
export interface FormatBarLabelParams {
  /** First day of the bar, in ISO 8601. */
  start: string | null | undefined;
  /** Step of the chart. */
  granularity: StatsGranularity | undefined;
  /** Start of the label of a week: "Sem. " or "S". */
  weekPrefix: string;
}

/**
 * Writes the label of a bar under the chart, as the mockup does.
 *
 * @returns The weekday of a day, "ven.", or the number of the week of its first day, "Sem. 45"
 *   or "S38"; an empty label for a day that is not one.
 */
export function formatBarLabel({ start, granularity, weekPrefix }: FormatBarLabelParams): string {
  const date = parseDay(start);
  if (!date) {
    return '';
  }
  if (granularity === 'day') {
    return weekdayFormat.format(date);
  }
  return `${weekPrefix}${String(getIsoWeek(start))}`;
}

/**
 * Gives the height of each bar, as a share of the highest one.
 *
 * @param bars Bars of the chart.
 * @returns From 0 to 1 for each bar, in their order; 0 for every bar when none has interactions.
 */
export function getBarRatios(bars: readonly ChartBarResponse[]): number[] {
  const values = bars.map(({ interactions }) => Math.max(0, interactions || 0));
  const highest = Math.max(0, ...values);
  return values.map((value) => (highest > 0 ? value / highest : 0));
}

/** Parameters of {@link summarizeChart}. */
export interface SummarizeChartParams {
  /** Bars of the chart. */
  bars: readonly ChartBarResponse[];
  /** Period of the chart. */
  period: StatsPeriodOption;
}

/**
 * Writes what the chart shows, for assistive technologies, as the mockup does.
 *
 * @returns "Interactions par semaine sur les 30 derniers jours, de 380 à 510.", or `undefined`
 *   without bars.
 */
export function summarizeChart({ bars, period }: SummarizeChartParams): string | undefined {
  if (bars.length === 0) {
    return undefined;
  }
  const values = bars.map(({ interactions }) => Math.max(0, interactions || 0));
  const lowest = formatCount(Math.min(...values));
  const highest = formatCount(Math.max(...values));
  const unit = period.unit.toLocaleLowerCase(APP_LOCALE);
  return `${STATS_TEXTS.interactions} ${unit} sur les ${period.longLabel}, de ${lowest} à ${highest}.`;
}
