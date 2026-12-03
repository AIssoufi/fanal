import { describe, expect, it } from 'vitest';

import type { Network } from '../constants/networks';
import {
  formatCount,
  getCountLevel,
  getFillPercent,
  getOverLimitSentence,
  toSafeCharacterCount,
} from './characterCount';

/** Narrow no-break space, which the French locale puts between thousands. */
const THOUSANDS_SEPARATOR = '\u202f';

describe('toSafeCharacterCount', () => {
  it('keeps a whole count and a positive limit', () => {
    expect(toSafeCharacterCount({ count: 212, limit: 3000 })).toEqual({ count: 212, limit: 3000 });
  });

  it('rounds a decimal count down', () => {
    expect(toSafeCharacterCount({ count: 12.8, limit: 280 }).count).toBe(12);
  });

  it.each([-3, Number.NaN, Number.POSITIVE_INFINITY, '12', undefined, null])(
    'counts %j as 0',
    (count) => {
      expect(toSafeCharacterCount({ count, limit: 280 }).count).toBe(0);
    },
  );

  it.each([0, -280, Number.NaN, Number.POSITIVE_INFINITY, '280', undefined])(
    'treats the limit %j as no limit',
    (limit) => {
      expect(toSafeCharacterCount({ count: 12, limit }).limit).toBeUndefined();
    },
  );
});

describe('getCountLevel', () => {
  it.each([
    [0, 'ok'],
    [252, 'ok'],
    [253, 'near'],
    [280, 'near'],
    [281, 'over'],
    [292, 'over'],
  ])('rates %j characters out of 280 as %s', (count, level) => {
    expect(getCountLevel({ count, limit: 280 })).toBe(level);
  });

  it('stays ok without a valid limit', () => {
    expect(getCountLevel({ count: 5000 })).toBe('ok');
    expect(getCountLevel({ count: 5000, limit: 0 })).toBe('ok');
  });
});

describe('getFillPercent', () => {
  it('gives the share of the limit', () => {
    expect(getFillPercent({ count: 112, limit: 280 })).toBe(40);
  });

  it('caps the share at 100', () => {
    expect(getFillPercent({ count: 292, limit: 280 })).toBe(100);
  });

  it('is empty without a valid limit or count', () => {
    expect(getFillPercent({ count: 112 })).toBe(0);
    expect(getFillPercent({ count: Number.NaN, limit: 280 })).toBe(0);
  });
});

describe('formatCount', () => {
  it('writes the count against the limit, thousands grouped', () => {
    expect(formatCount({ count: 212, limit: 3000 })).toBe(`212 / 3${THOUSANDS_SEPARATOR}000`);
    expect(formatCount({ count: 292, limit: 280 })).toBe('292 / 280');
  });

  it('writes the count alone without a valid limit', () => {
    expect(formatCount({ count: 1234 })).toBe(`1${THOUSANDS_SEPARATOR}234`);
    expect(formatCount({ count: -1, limit: -1 })).toBe('0');
  });
});

describe('getOverLimitSentence', () => {
  it('explains how far the text passes the limit of the network', () => {
    expect(getOverLimitSentence({ count: 292, limit: 280, network: 'x' })).toBe(
      'Ce texte dépasse de 12 caractères la limite de X.',
    );
  });

  it('writes a single character in the singular', () => {
    expect(getOverLimitSentence({ count: 281, limit: 280, network: 'x' })).toBe(
      'Ce texte dépasse de 1 caractère la limite de X.',
    );
  });

  it.each([
    [280, 280, 'x'],
    [292, undefined, 'x'],
    [292, 280, 'instagram'],
    [292, 280, undefined],
  ])('says nothing for %j characters, limit %j, network %j', (count, limit, network) => {
    expect(getOverLimitSentence({ count, limit, network: network as Network })).toBeUndefined();
  });
});
