import { describe, expect, it } from 'vitest';

import { CALLOUT_TONES } from './constants';
import { getCalloutTone, isCalloutTone, isText } from './utils';

describe('isCalloutTone', () => {
  it.each(CALLOUT_TONES)('accepts "%s"', (tone) => {
    expect(isCalloutTone(tone)).toBe(true);
  });

  it.each([undefined, null, '', 'Danger', 'notice', 'toString', 42, {}, ['neutral']])(
    'rejects %j',
    (value) => {
      expect(isCalloutTone(value)).toBe(false);
    },
  );
});

describe('getCalloutTone', () => {
  it.each(CALLOUT_TONES)('keeps "%s"', (tone) => {
    expect(getCalloutTone(tone)).toBe(tone);
  });

  it.each([undefined, null, '', 'warning', 3])('falls back to danger for %j', (value) => {
    expect(getCalloutTone(value)).toBe('danger');
  });
});

describe('isText', () => {
  it.each(['Démo partagée', ' a '])('accepts %j', (value) => {
    expect(isText(value)).toBe(true);
  });

  it.each([undefined, null, '', '   ', '\n\t', 42, {}, ['Démo']])('rejects %j', (value) => {
    expect(isText(value)).toBe(false);
  });
});
