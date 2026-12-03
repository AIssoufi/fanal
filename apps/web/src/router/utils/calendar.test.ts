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

  it.each([{}, { vue: 'jour' }, { vue: 7 }, { vue: null }, { autre: 'semaine' }])(
    'falls back to the month view for %j',
    (search) => {
      expect(parseCalendarSearch(search)).toEqual({});
    },
  );
});
