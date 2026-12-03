import { describe, expect, it } from 'vitest';

import * as styles from './LogoMark.css';
import { getFrameClass } from './utils';

describe('getFrameClass', () => {
  it('returns the class of each known tone', () => {
    expect(getFrameClass('default')).toBe(styles.frame.default);
    expect(getFrameClass('nav')).toBe(styles.frame.nav);
  });

  it.each(['Nav', 'dark', '', 'toString', undefined, null, 1])(
    'falls back to the page outline for %j',
    (tone) => {
      expect(getFrameClass(tone)).toBe(styles.frame.default);
    },
  );
});
