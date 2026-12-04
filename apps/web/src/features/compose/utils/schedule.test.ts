import { describe, expect, it } from 'vitest';

import {
  formatAccountCount,
  formatClockMoment,
  formatScheduleDay,
  formatScheduledMoment,
  formatScheduleHour,
  getFullPreviewSubtitle,
  getPreviewWhen,
  getScheduleSummary,
} from './schedule';

describe('formatScheduleDay', () => {
  it('writes the day as the sentence of the mockup does', () => {
    expect(formatScheduleDay('2026-12-10')).toBe('jeudi 10 décembre');
  });

  it('writes the first of the month as an ordinal', () => {
    expect(formatScheduleDay('2027-01-01')).toBe('vendredi 1er janvier');
  });

  it.each(['', '2027-02-29', '10/12/2026'])('writes nothing for "%s"', (date) => {
    expect(formatScheduleDay(date)).toBeUndefined();
  });
});

describe('formatScheduleHour', () => {
  it.each([
    ['09:30', '09 h 30'],
    ['00:00', '00 h 00'],
    ['23:59:59', '23 h 59'],
  ])('writes %s as "%s"', (time, written) => {
    expect(formatScheduleHour(time)).toBe(written);
  });

  it.each(['', '24:00', '9h30'])('writes nothing for "%s"', (time) => {
    expect(formatScheduleHour(time)).toBeUndefined();
  });
});

describe('formatAccountCount', () => {
  it.each([
    [0, 'aucun compte'],
    [1, '1 compte'],
    [2, '2 comptes'],
    [-1, 'aucun compte'],
    [1.5, 'aucun compte'],
    [Number.NaN, 'aucun compte'],
  ])('writes %s accounts as "%s"', (count, written) => {
    expect(formatAccountCount(count)).toBe(written);
  });
});

describe('getScheduleSummary', () => {
  const scheduled = { mode: 'schedule', date: '2026-12-10', time: '09:30', repeat: false } as const;

  it('tells the planned date of the mockup', () => {
    expect(getScheduleSummary({ ...scheduled, accountCount: 3 })).toBe(
      'Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes.',
    );
  });

  it('tells the repetition each day', () => {
    expect(getScheduleSummary({ ...scheduled, repeat: true, accountCount: 1 })).toBe(
      'Sera publiée le jeudi 10 décembre à 09 h 30 sur 1 compte, puis chaque jour à la même heure.',
    );
  });

  it.each([
    ['day', { date: '' }],
    ['time', { time: '' }],
    ['valid day', { date: '2027-02-29' }],
  ])('asks for a date without a %s', (_label, missing) => {
    expect(getScheduleSummary({ ...scheduled, ...missing, accountCount: 0 })).toBe(
      'Sera publiée à une date à choisir sur aucun compte.',
    );
  });

  it('tells a publication now', () => {
    expect(getScheduleSummary({ ...scheduled, mode: 'now', accountCount: 2 })).toBe(
      'Publication immédiate sur 2 comptes.',
    );
  });

  it('tells a draft, whatever its date', () => {
    expect(getScheduleSummary({ ...scheduled, mode: 'draft', accountCount: 2 })).toBe(
      'Enregistrée en brouillon, visible par toute l’équipe dans Brouillons.',
    );
  });
});

describe('getPreviewWhen', () => {
  it('writes the planned date of a scheduled post', () => {
    expect(getPreviewWhen({ mode: 'schedule', date: '2026-12-10', time: '09:30' })).toBe(
      '10 déc. à 09 h 30',
    );
  });

  it('writes "programmé" without a full date', () => {
    expect(getPreviewWhen({ mode: 'schedule', date: '', time: '09:30' })).toBe('programmé');
    expect(getPreviewWhen({ mode: 'schedule', date: '2026-12-10', time: '' })).toBe('programmé');
  });

  it('writes the other modes as the mockup does', () => {
    expect(getPreviewWhen({ mode: 'now', date: '2026-12-10', time: '09:30' })).toBe('à l’instant');
    expect(getPreviewWhen({ mode: 'draft', date: '2026-12-10', time: '09:30' })).toBe('brouillon');
  });
});

describe('formatScheduledMoment', () => {
  it('writes the planned date on the clock of the user', () => {
    expect(formatScheduledMoment({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris' })).toBe(
      'Jeudi 10 décembre à 09 h 30',
    );
    expect(
      formatScheduledMoment({ value: '2026-12-10T08:30:00Z', timeZone: 'America/Montreal' }),
    ).toBe('Jeudi 10 décembre à 03 h 30');
  });

  it.each([null, undefined, '', 'demain'])('writes nothing for %s', (value) => {
    expect(formatScheduledMoment({ value, timeZone: 'Europe/Paris' })).toBeUndefined();
  });
});

describe('formatClockMoment', () => {
  it('writes a day and a time as a moment, capitalized', () => {
    expect(formatClockMoment({ date: '2026-12-10', time: '09:30' })).toBe(
      'Jeudi 10 décembre à 09 h 30',
    );
    expect(formatClockMoment({ date: '2027-01-01', time: '00:00' })).toBe(
      'Vendredi 1er janvier à 00 h 00',
    );
  });

  it('writes nothing without a valid day and time', () => {
    expect(formatClockMoment({ date: '', time: '09:30' })).toBeUndefined();
    expect(formatClockMoment({ date: '2026-02-30', time: '09:30' })).toBeUndefined();
    expect(formatClockMoment({ date: '2026-12-10', time: '' })).toBeUndefined();
    expect(formatClockMoment({ date: '2026-12-10', time: '24:00' })).toBeUndefined();
  });
});

describe('getFullPreviewSubtitle', () => {
  it('writes the planned date of a scheduled post, then its accounts', () => {
    expect(
      getFullPreviewSubtitle({
        mode: 'schedule',
        date: '2026-12-10',
        time: '09:30',
        accountCount: 3,
      }),
    ).toBe('Jeudi 10 décembre à 09 h 30 · 3 comptes');
  });

  it('writes the accounts alone without a full date', () => {
    expect(
      getFullPreviewSubtitle({ mode: 'schedule', date: '', time: '09:30', accountCount: 1 }),
    ).toBe('1 compte');
  });

  it('writes the accounts alone in the other modes', () => {
    expect(
      getFullPreviewSubtitle({ mode: 'now', date: '2026-12-10', time: '09:30', accountCount: 0 }),
    ).toBe('aucun compte');
    expect(
      getFullPreviewSubtitle({ mode: 'draft', date: '2026-12-10', time: '09:30', accountCount: 2 }),
    ).toBe('2 comptes');
  });
});
