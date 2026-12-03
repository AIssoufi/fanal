import { describe, expect, it } from 'vitest';

import { getReconnectedMessage } from './utils';

describe('getReconnectedMessage', () => {
  it('tells the network is back without a count when no change was sent', () => {
    expect(getReconnectedMessage(0)).toBe('De nouveau en ligne.');
  });

  it('counts one change sent in the singular', () => {
    expect(getReconnectedMessage(1)).toBe('De nouveau en ligne. 1 modification synchronisée.');
  });

  it.each([
    [2, '2 modifications synchronisées'],
    [15, '15 modifications synchronisées'],
  ])('counts %i changes sent in the plural', (count, changes) => {
    expect(getReconnectedMessage(count)).toBe(`De nouveau en ligne. ${changes}.`);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null, undefined])(
    'leaves the count out for %j',
    (value) => {
      expect(getReconnectedMessage(value)).toBe('De nouveau en ligne.');
    },
  );
});
