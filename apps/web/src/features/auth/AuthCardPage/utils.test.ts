import { describe, expect, it } from 'vitest';

import { getAuthCardWidth } from './utils';

describe('getAuthCardWidth', () => {
  it.each(['wide', 'narrow'])('keeps the width "%s"', (width) => {
    expect(getAuthCardWidth(width)).toBe(width);
  });

  it.each([undefined, null, '', 'huge', 'WIDE', ' narrow', 480, {}])(
    'takes the wide card for %j',
    (width) => {
      expect(getAuthCardWidth(width)).toBe('wide');
    },
  );
});
