import { describe, expect, it } from 'vitest';

import { getUniqueOptions, isSegmentedOption } from './utils';

const NOW = { value: 'now', label: 'Publier maintenant' };
const SCHEDULE = { value: 'schedule', label: 'Programmer' };

describe('isSegmentedOption', () => {
  it('accepts an option with a text value and label', () => {
    expect(isSegmentedOption(NOW)).toBe(true);
    expect(isSegmentedOption({ ...SCHEDULE, disabled: true })).toBe(true);
  });

  it.each([null, undefined, 'now', 3, {}, { value: 'now' }, { value: 1, label: 'Un' }])(
    'rejects %j',
    (option) => {
      expect(isSegmentedOption(option)).toBe(false);
    },
  );
});

describe('getUniqueOptions', () => {
  it('keeps the usable options once per value, in their first order', () => {
    expect(getUniqueOptions([NOW, null, SCHEDULE, { ...NOW, label: 'Encore' }])).toEqual([
      NOW,
      SCHEDULE,
    ]);
  });

  it.each([undefined, null, 'now', {}])('gives an empty list for %j', (options) => {
    expect(getUniqueOptions(options)).toEqual([]);
  });
});
