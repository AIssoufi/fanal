import { describe, expect, it } from 'vitest';

import { buildDashboardFigures } from './figures';

/** Months of the Dashboard mockup. */
const MONTHS = { month: 'décembre', previousMonth: 'novembre' };

/** Counts of the Dashboard mockup. */
const MOCKUP_COUNTS = {
  scheduled: { total: 8, today: 2 },
  drafts: { total: 4, dated: 3 },
  published: { publications: 38, accounts: 5 },
  accounts: { connected: 5, expiring: 1 },
};

describe('buildDashboardFigures', () => {
  it('writes the four figures of the Dashboard mockup', () => {
    expect(buildDashboardFigures({ ...MONTHS, ...MOCKUP_COUNTS })).toEqual([
      {
        label: 'Programmées en décembre',
        value: '8',
        hint: 'dont 2 aujourd’hui',
        compactLabel: 'Programmées',
        compactHint: 'en décembre',
      },
      {
        label: 'Brouillons',
        value: '4',
        hint: '3 avec une date prévue',
        compactHint: '3 datés',
      },
      {
        label: 'Publiées en novembre',
        value: '38',
        hint: 'sur 5 comptes',
        compactLabel: 'Publiées',
        compactHint: 'en novembre',
        isHiddenOnPhone: true,
      },
      {
        label: 'Comptes connectés',
        value: '5',
        hint: '1 à reconnecter bientôt',
        compactLabel: 'Comptes',
        compactHint: '1 à reconnecter',
        isHiddenOnPhone: true,
      },
    ]);
  });

  it('writes one dated draft in the singular on a tablet', () => {
    const figures = buildDashboardFigures({
      ...MONTHS,
      ...MOCKUP_COUNTS,
      drafts: { total: 2, dated: 1 },
    });

    expect(figures[1]?.compactHint).toBe('1 daté');
  });

  it('writes one account in the singular, and the thousands with a narrow space', () => {
    const figures = buildDashboardFigures({
      ...MONTHS,
      ...MOCKUP_COUNTS,
      published: { publications: 1250, accounts: 1 },
    });

    expect(figures[2]).toMatchObject({
      label: 'Publiées en novembre',
      value: '1\u202f250',
      hint: 'sur 1 compte',
    });
  });

  it('leaves out the lines whose count is zero', () => {
    const figures = buildDashboardFigures({
      ...MONTHS,
      scheduled: { total: 3, today: 0 },
      drafts: { total: 0, dated: 0 },
      published: { publications: 0, accounts: 0 },
      accounts: { connected: 5, expiring: 0 },
    });

    expect(figures.map(({ label, hint, compactHint }) => ({ label, hint, compactHint }))).toEqual([
      { label: 'Programmées en décembre', hint: undefined, compactHint: 'en décembre' },
      { label: 'Brouillons', hint: undefined, compactHint: '' },
      { label: 'Publiées en novembre', hint: undefined, compactHint: 'en novembre' },
      { label: 'Comptes connectés', hint: undefined, compactHint: '' },
    ]);
  });

  it.each([[Number.NaN], [-2], [Number.POSITIVE_INFINITY]])(
    'writes 0 and no line for a count of %d',
    (count) => {
      const figures = buildDashboardFigures({
        ...MONTHS,
        scheduled: { total: count, today: count },
        drafts: { total: count, dated: count },
        published: { publications: count, accounts: count },
        accounts: { connected: count, expiring: count },
      });

      expect(figures.map(({ value, hint }) => ({ value, hint }))).toEqual(
        Array.from({ length: 4 }, () => ({ value: '0', hint: undefined })),
      );
      expect(figures.map(({ compactHint }) => compactHint)).toEqual([
        'en décembre',
        '',
        'en novembre',
        '',
      ]);
    },
  );
});
