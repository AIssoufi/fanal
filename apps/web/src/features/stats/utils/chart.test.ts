import { describe, expect, it } from 'vitest';

import type { ChartBarResponse } from '../../../api/types';
import { getStatsPeriodOption } from './periods';
import { formatBarLabel, getBarRatios, getIsoWeek, summarizeChart } from './chart';

/**
 * Builds bars of the chart from their interactions.
 *
 * @param values Interactions of each bar.
 * @returns The bars, all on December 2, 2026.
 */
function barsOf(values: number[]): ChartBarResponse[] {
  return values.map((interactions) => ({ start: '2026-12-02', end: '2026-12-02', interactions }));
}

describe('getIsoWeek', () => {
  it.each([
    ['2026-11-03', 45],
    ['2026-11-30', 49],
    ['2026-12-06', 49],
    ['2026-09-04', 36],
    ['2026-01-01', 1],
    ['2027-01-01', 53],
    ['2027-01-04', 1],
    ['2025-12-29', 1],
  ])('numbers the week of %s %i', (day, week) => {
    expect(getIsoWeek(day)).toBe(week);
  });

  it.each([undefined, null, '', 'hier'])('gives no week for %s', (day) => {
    expect(getIsoWeek(day)).toBeUndefined();
  });
});

describe('formatBarLabel', () => {
  it('writes the weekday of a day', () => {
    expect(formatBarLabel({ start: '2026-11-27', granularity: 'day', weekPrefix: 'Sem. ' })).toBe(
      'ven.',
    );
    expect(formatBarLabel({ start: '2026-12-02', granularity: 'day', weekPrefix: 'S' })).toBe(
      'mer.',
    );
  });

  it('writes the week of the first day of a week, with the prefix of the period', () => {
    expect(formatBarLabel({ start: '2026-11-03', granularity: 'week', weekPrefix: 'Sem. ' })).toBe(
      'Sem. 45',
    );
    expect(formatBarLabel({ start: '2026-09-14', granularity: 'week', weekPrefix: 'S' })).toBe(
      'S38',
    );
  });

  it.each([undefined, '', 'hier'])('writes nothing for the day %s', (start) => {
    expect(formatBarLabel({ start, granularity: 'week', weekPrefix: 'S' })).toBe('');
  });
});

describe('getBarRatios', () => {
  it('measures each bar against the highest', () => {
    expect(getBarRatios(barsOf([380, 455, 510, 0]))).toEqual([380 / 510, 455 / 510, 1, 0]);
  });

  it('gives flat bars without interactions, and nothing without bars', () => {
    expect(getBarRatios(barsOf([0, 0]))).toEqual([0, 0]);
    expect(getBarRatios([])).toEqual([]);
  });

  it('reads a negative or missing value as none', () => {
    expect(getBarRatios(barsOf([-5, Number.NaN, 10]))).toEqual([0, 0, 1]);
  });
});

describe('summarizeChart', () => {
  it('tells the step, the period and the range of the bars', () => {
    expect(
      summarizeChart({
        bars: barsOf([380, 455, 510, 495, 470]),
        period: getStatsPeriodOption('30d'),
      }),
    ).toBe('Interactions par semaine sur les 30 derniers jours, de 380 à 510.');
    expect(summarizeChart({ bars: barsOf([62, 113]), period: getStatsPeriodOption('7d') })).toBe(
      'Interactions par jour sur les 7 derniers jours, de 62 à 113.',
    );
  });

  it('summarizes nothing without bars, and reads a negative value as none', () => {
    expect(summarizeChart({ bars: [], period: getStatsPeriodOption('7d') })).toBeUndefined();
    expect(summarizeChart({ bars: barsOf([-4, 12]), period: getStatsPeriodOption('7d') })).toBe(
      'Interactions par jour sur les 7 derniers jours, de 0 à 12.',
    );
  });
});
