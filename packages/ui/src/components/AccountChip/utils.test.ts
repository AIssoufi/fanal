import { describe, expect, it } from 'vitest';

import { formatAccountMeta } from './utils';

describe('formatAccountMeta', () => {
  it('writes the network, then the handle', () => {
    expect(formatAccountMeta({ network: 'facebook', handle: '@maisonlumen' })).toBe(
      'Facebook · @maisonlumen',
    );
  });

  it('trims the handle', () => {
    expect(formatAccountMeta({ network: 'youtube', handle: ' @lumenatelier ' })).toBe(
      'YouTube · @lumenatelier',
    );
  });

  it.each([undefined, null, '', '   ', 42])(
    'writes the network alone for the handle %j',
    (handle) => {
      expect(formatAccountMeta({ network: 'x', handle })).toBe('X');
    },
  );
});
