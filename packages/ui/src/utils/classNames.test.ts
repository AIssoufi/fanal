import { describe, expect, it } from 'vitest';

import { joinClassNames } from './classNames';

describe('joinClassNames', () => {
  it('joins class names with a space', () => {
    expect(joinClassNames(['base', 'primary', 'custom'])).toBe('base primary custom');
  });

  it('skips falsy and empty values', () => {
    expect(joinClassNames(['base', undefined, null, false, '', 'custom'])).toBe('base custom');
  });

  it('returns an empty string when no class applies', () => {
    expect(joinClassNames([])).toBe('');
    expect(joinClassNames([undefined, ''])).toBe('');
  });
});
