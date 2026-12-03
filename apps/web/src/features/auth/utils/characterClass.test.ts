import { describe, expect, it } from 'vitest';

import { toCharacterClass } from './characterClass';

describe('toCharacterClass', () => {
  it('writes ranges and single code points as escapes', () => {
    expect(
      toCharacterClass([
        [0x09, 0x0d],
        [0x20, 0x20],
        [0x2000, 0x200a],
      ]),
    ).toBe('\\u{9}-\\u{d}\\u{20}\\u{2000}-\\u{200a}');
  });

  it('gives a class that matches its code points only', () => {
    const blank = new RegExp(`^[${toCharacterClass([[0x1c, 0x20]])}]$`, 'u');

    expect(blank.test(String.fromCodePoint(0x1c))).toBe(true);
    expect(blank.test(' ')).toBe(true);
    expect(blank.test(String.fromCodePoint(0x1b))).toBe(false);
    expect(blank.test('a')).toBe(false);
  });

  it('writes nothing for no range', () => {
    expect(toCharacterClass([])).toBe('');
  });
});
