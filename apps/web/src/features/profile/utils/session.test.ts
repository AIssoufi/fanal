import { describe, expect, it } from 'vitest';

import { getDemoSessionLine, getSessionLine } from './session';

/** Tuesday 8 December 2026, 16:00 in Paris. */
const NOW = new Date('2026-12-08T15:00:00Z');

describe('getSessionLine', () => {
  it('tells since which day the session is open', () => {
    expect(getSessionLine({ startedAt: '2026-12-01T08:15:00Z', now: NOW })).toBe(
      'Session ouverte sur cet ordinateur depuis le 1er décembre.',
    );
  });

  it.each([null, undefined, '', 'demain'])('gives nothing for the start %j', (startedAt) => {
    expect(getSessionLine({ startedAt, now: NOW })).toBeUndefined();
  });
});

describe('getDemoSessionLine', () => {
  it('tells the hour the visitor entered the demo today, as the DemoProfile mockup', () => {
    expect(getDemoSessionLine({ startedAt: '2026-12-08T13:32:00Z', now: NOW })).toBe(
      'Dans la démo depuis 14 h 32. La remise à zéro de cette nuit fermera la session.',
    );
  });

  it('tells the day of a session opened another day', () => {
    expect(
      getDemoSessionLine({
        startedAt: '2026-12-07T21:10:00Z',
        timeZone: 'Europe/Paris',
        now: NOW,
      }),
    ).toBe(
      'Dans la démo depuis le 7 décembre à 22 h 10. La remise à zéro de cette nuit fermera la ' +
        'session.',
    );
  });

  it.each([null, undefined, '', 'demain'])(
    'keeps the end of the line alone for the start %j',
    (startedAt) => {
      expect(getDemoSessionLine({ startedAt, now: NOW })).toBe(
        'La remise à zéro de cette nuit fermera la session.',
      );
    },
  );
});
