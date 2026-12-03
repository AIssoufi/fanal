import type { CodePointRange } from '../types';

/** Base of the code points written in an escape of a regular expression. */
const HEXADECIMAL = 16;

/**
 * Writes a code point as an escape of a regular expression with the `u` flag.
 *
 * @param codePoint Code point, such as 0x1c.
 * @returns The escape, such as `\u{1c}`.
 */
function escapeCodePoint(codePoint: number): string {
  return `\\u{${codePoint.toString(HEXADECIMAL)}}`;
}

/**
 * Writes ranges of code points as the inside of a character class of a regular expression with
 * the `u` flag, escaped so that the expression holds no control character.
 *
 * @param ranges Ranges of code points, first and last included.
 * @returns The inside of the class, without its brackets.
 * @example toCharacterClass([[0x09, 0x0d], [0x20, 0x20]]) // "\\u{9}-\\u{d}\\u{20}"
 */
export function toCharacterClass(ranges: readonly CodePointRange[]): string {
  return ranges
    .map(([first, last]) =>
      first === last
        ? escapeCodePoint(first)
        : `${escapeCodePoint(first)}-${escapeCodePoint(last)}`,
    )
    .join('');
}
