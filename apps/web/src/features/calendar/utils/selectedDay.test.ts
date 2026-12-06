import { describe, expect, it } from 'vitest';

import { formatSelectedDayMeta, formatSelectedDayTitle } from './selectedDay';

describe('formatSelectedDayTitle', () => {
  it('starts with « Aujourd’hui » on the day it is', () => {
    expect(formatSelectedDayTitle({ day: '2026-12-03', today: '2026-12-03' })).toBe(
      'Aujourd’hui, jeudi 3 décembre',
    );
  });

  it.each([
    ['2026-12-05', 'Samedi 5 décembre'],
    ['2026-12-01', 'Mardi 1er décembre'],
    ['2026-12-02', 'Mercredi 2 décembre'],
  ])('writes another day %s in full, capitalized', (day, title) => {
    expect(formatSelectedDayTitle({ day, today: '2026-12-03' })).toBe(title);
  });

  it.each([[''], ['2026-02-30'], ['demain']])('writes nothing for the day %j', (day) => {
    expect(formatSelectedDayTitle({ day, today: day })).toBe('');
  });
});

describe('formatSelectedDayMeta', () => {
  it.each([
    [{ status: 'scheduled', networks: ['linkedin'] }, 'Programmée · LinkedIn'],
    [{ status: 'published', networks: ['facebook', 'linkedin'] }, 'Publiée · Facebook, LinkedIn'],
    [{ status: 'draft', networks: [] }, 'Brouillon'],
    [{ status: 'failed', networks: ['x'] }, 'Échec · X'],
    [{ status: 'pending_review', networks: ['linkedin'] }, 'À valider · LinkedIn'],
  ] as const)('writes %j as %s', (entry, meta) => {
    expect(formatSelectedDayMeta({ status: entry.status, networks: [...entry.networks] })).toBe(
      meta,
    );
  });
});
