import { describe, expect, it } from 'vitest';

import { isCalendarView, parseCalendarSearch } from './calendar';

describe('isCalendarView', () => {
  it.each(['mois', 'semaine'])('accepts %j', (view) => {
    expect(isCalendarView(view)).toBe(true);
  });

  it.each(['jour', 'Semaine', '', undefined, null, 1])('rejects %j', (view) => {
    expect(isCalendarView(view)).toBe(false);
  });
});

describe('parseCalendarSearch', () => {
  it('keeps the week view', () => {
    expect(parseCalendarSearch({ vue: 'semaine' })).toEqual({ vue: 'semaine' });
  });

  it('leaves out the month view, which is the default', () => {
    expect(parseCalendarSearch({ vue: 'mois' })).toEqual({});
  });

  it('keeps a day of the month or week to show', () => {
    expect(parseCalendarSearch({ vue: 'semaine', jour: '2026-12-03' })).toEqual({
      vue: 'semaine',
      jour: '2026-12-03',
    });
    expect(parseCalendarSearch({ jour: '2027-01-01' })).toEqual({ jour: '2027-01-01' });
  });

  it('keeps the id of a post to detail', () => {
    const publication = '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6';

    expect(parseCalendarSearch({ vue: 'semaine', jour: '2026-12-03', publication })).toEqual({
      vue: 'semaine',
      jour: '2026-12-03',
      publication,
    });
    expect(parseCalendarSearch({ publication: publication.toUpperCase() })).toEqual({
      publication: publication.toUpperCase(),
    });
  });

  it.each([
    'portrait',
    '3f0a1b2c-0008-4d5e-9f60-718293a4b5c',
    `x3f0a1b2c-0008-4d5e-9f60-718293a4b5c6`,
    '',
    8,
    null,
  ])('details the next post for the id %j', (publication) => {
    expect(parseCalendarSearch({ publication })).toEqual({});
  });

  it.each(['2026-02-30', '2026-12-3', 'demain', '', 20261203, null])(
    'shows today for the day %j',
    (jour) => {
      expect(parseCalendarSearch({ jour })).toEqual({});
    },
  );

  it.each([{}, { vue: 'jour' }, { vue: 7 }, { vue: null }, { autre: 'semaine' }])(
    'falls back to the month view for %j',
    (search) => {
      expect(parseCalendarSearch(search)).toEqual({});
    },
  );
});
