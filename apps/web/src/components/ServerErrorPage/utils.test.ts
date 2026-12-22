import { describe, expect, it } from 'vitest';

import { formatErrorMoment, getRetryStatusText, getSupportReferenceText } from './utils';

/** 3 December 2026, 13:54 in Paris, the moment of the mockup. */
const MOCKUP_MOMENT = new Date('2026-12-03T12:54:00Z');

describe('getRetryStatusText', () => {
  it('says nothing before the first try', () => {
    expect(getRetryStatusText(0)).toBe('');
  });

  it('counts one failed try in the singular', () => {
    expect(getRetryStatusText(1)).toBe(
      'Toujours indisponible après 1 essai. Nouvelle tentative automatique dans 30 secondes.',
    );
  });

  it.each([
    [2, '2 essais'],
    [12, '12 essais'],
  ])('counts %i failed tries in the plural', (count, tries) => {
    expect(getRetryStatusText(count)).toBe(
      `Toujours indisponible après ${tries}. Nouvelle tentative automatique dans 30 secondes.`,
    );
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null, undefined])(
    'says nothing for %j',
    (value) => {
      expect(getRetryStatusText(value)).toBe('');
    },
  );
});

describe('formatErrorMoment', () => {
  it('writes the moment in French, in the Paris time zone', () => {
    expect(formatErrorMoment(MOCKUP_MOMENT)).toBe('3 déc. 2026, 13 h 54');
  });

  it('pads the hours and minutes to two digits', () => {
    expect(formatErrorMoment(new Date('2026-07-14T07:05:00Z'))).toBe('14 juil. 2026, 09 h 05');
  });

  it('writes midnight as 00 h', () => {
    expect(formatErrorMoment(new Date('2026-01-01T23:00:00Z'))).toBe('2 janv. 2026, 00 h 00');
  });

  it.each([new Date(Number.NaN), undefined, null, '2026-12-03', 1764766440000])(
    'writes nothing for %j',
    (value) => {
      expect(formatErrorMoment(value)).toBe('');
    },
  );
});

describe('getSupportReferenceText', () => {
  it('gives the reference and the moment of the error', () => {
    expect(getSupportReferenceText({ reference: '7F3A-21C9', occurredAt: MOCKUP_MOMENT })).toBe(
      'Référence de l’erreur pour le support\u00a0: 7F3A-21C9 · 3 déc. 2026, 13 h 54',
    );
  });

  it('gives the reference alone without a valid moment', () => {
    expect(
      getSupportReferenceText({ reference: ' 7F3A-21C9 ', occurredAt: new Date(Number.NaN) }),
    ).toBe('Référence de l’erreur pour le support\u00a0: 7F3A-21C9');
    expect(getSupportReferenceText({ reference: '7F3A-21C9' })).toBe(
      'Référence de l’erreur pour le support\u00a0: 7F3A-21C9',
    );
  });

  it.each([undefined, '', '   ', 42 as unknown as string])(
    'writes nothing for the reference %j',
    (reference) => {
      expect(getSupportReferenceText({ reference, occurredAt: MOCKUP_MOMENT })).toBe('');
    },
  );
});
