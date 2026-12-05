import { describe, expect, it } from 'vitest';

import type { ComposeMode } from '../store/types';
import { formatShortClockMoment, getPhoneScheduleLabel } from './phoneSchedule';

describe('formatShortClockMoment', () => {
  it.each([
    ['2026-12-10', '09:30', 'Jeudi 10 déc. à 09 h 30'],
    ['2027-01-01', '00:00', 'Vendredi 1er janv. à 00 h 00'],
    ['2026-03-29', '23:59', 'Dimanche 29 mars à 23 h 59'],
  ])('writes %s at %s as « %s »', (date, time, moment) => {
    expect(formatShortClockMoment({ date, time })).toBe(moment);
  });

  it.each([
    ['', '09:30'],
    ['2026-02-30', '09:30'],
    ['10/12/2026', '09:30'],
    ['2026-12-10', ''],
    ['2026-12-10', '24:00'],
    ['2026-12-10', '9h30'],
  ])('writes nothing for the day %j and the time %j', (date, time) => {
    expect(formatShortClockMoment({ date, time })).toBeUndefined();
  });
});

describe('getPhoneScheduleLabel', () => {
  it('gives the planned date in « Programmer »', () => {
    expect(getPhoneScheduleLabel({ mode: 'schedule', date: '2026-12-10', time: '09:30' })).toBe(
      'Jeudi 10 déc. à 09 h 30',
    );
  });

  it.each([
    ['', ''],
    ['2026-12-10', ''],
    ['', '09:30'],
  ])('asks for a date in « Programmer » without a full one: %j %j', (date, time) => {
    expect(getPhoneScheduleLabel({ mode: 'schedule', date, time })).toBe('Date à choisir');
  });

  it.each<[ComposeMode, string]>([
    ['now', 'Publier maintenant'],
    ['draft', 'Brouillon'],
  ])('names the mode %s, whatever the date', (mode, label) => {
    expect(getPhoneScheduleLabel({ mode, date: '2026-12-10', time: '09:30' })).toBe(label);
  });

  it('asks for a date for a mode it does not know', () => {
    const unknown = 'later' as unknown as ComposeMode;

    expect(getPhoneScheduleLabel({ mode: unknown, date: '', time: '' })).toBe('Date à choisir');
  });
});
