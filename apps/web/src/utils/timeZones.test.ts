import { describe, expect, it } from 'vitest';

import { toUsableTimeZone } from './timeZones';

describe('toUsableTimeZone', () => {
  it('keeps a time zone that Intl knows', () => {
    expect(toUsableTimeZone('Indian/Comoro')).toBe('Indian/Comoro');
  });

  it.each([undefined, '', 'Europe/Lumen'])('falls back to Paris for %j', (timeZone) => {
    expect(toUsableTimeZone(timeZone)).toBe('Europe/Paris');
  });
});
