import { describe, expect, it } from 'vitest';

import { BANNER_TONES } from './constants';
import { getBannerTone, isBannerTone } from './utils';

describe('isBannerTone', () => {
  it.each(BANNER_TONES)('accepts "%s"', (tone) => {
    expect(isBannerTone(tone)).toBe(true);
  });

  it.each([undefined, null, '', 'Notice', 'error', 'toString', 42, {}, ['success']])(
    'rejects %j',
    (value) => {
      expect(isBannerTone(value)).toBe(false);
    },
  );
});

describe('getBannerTone', () => {
  it.each(BANNER_TONES)('keeps "%s"', (tone) => {
    expect(getBannerTone(tone)).toBe(tone);
  });

  it.each([undefined, null, '', 'warning', 3])('falls back to notice for %j', (value) => {
    expect(getBannerTone(value)).toBe('notice');
  });
});
