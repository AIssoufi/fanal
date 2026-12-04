import { describe, expect, it } from 'vitest';

import { parseLinkTokenSearch } from './linkToken';

describe('parseLinkTokenSearch', () => {
  it('reads the token of the link as it is', () => {
    expect(parseLinkTokenSearch({ jeton: 'q3J5mV0sZ8xL1tR7wC2nB6yK4h-_9' })).toEqual({
      jeton: 'q3J5mV0sZ8xL1tR7wC2nB6yK4h-_9',
    });
  });

  it.each([undefined, null, '', '   ', 1234, true, { a: 1 }, ['a']])(
    'sets the token %j to undefined, over the value of the address',
    (jeton) => {
      const search = parseLinkTokenSearch({ jeton });

      expect(search).toHaveProperty('jeton', undefined);
    },
  );

  it('drops the other search parameters', () => {
    expect(parseLinkTokenSearch({ jeton: 'abc', retour: '/brouillons' })).toEqual({
      jeton: 'abc',
    });
  });

  it('gives nothing without parameters', () => {
    expect(parseLinkTokenSearch({})).toEqual({});
  });
});
