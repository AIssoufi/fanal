import type { StyleRule } from '@vanilla-extract/css';

/** Style of a text left whole: no line limit. */
const NO_CLAMP: StyleRule = {};

/**
 * Writes a number of lines as the value of `-webkit-line-clamp`.
 *
 * @param lines A positive whole number, or a CSS value such as `var(--lines)`.
 * @returns The value, or `undefined` for a number that is not a positive whole number, a blank
 *   text or a value of another type.
 */
function toLineClampValue(lines: unknown): string | undefined {
  const isLineCount = typeof lines === 'number' && Number.isInteger(lines) && lines > 0;
  if (isLineCount) {
    return String(lines);
  }
  const isCssValue = typeof lines === 'string' && lines.trim() !== '';
  return isCssValue ? lines.trim() : undefined;
}

/**
 * Style that cuts a text after a number of lines with an ellipsis, which the design rules make
 * mandatory for a text cut on several lines ("Retours" in the "Règles de conception" of the design
 * system). Spread it in a `style`.
 *
 * It relies on `-webkit-line-clamp`, the only technique that every browser supports, which needs
 * the deprecated `-webkit-box-orient`: the lint exception below is the only one it takes.
 *
 * @param lines The number of lines, or a CSS value such as `var(--lines)` when it changes at run
 *   time. A number that is not a positive whole number, or a blank value, leaves the text whole.
 * @returns The style properties of the cut.
 * @example style({ ...lineClamp(2), color: vars.color.inkSoft })
 */
export function lineClamp(lines: number | string): StyleRule {
  const value = toLineClampValue(lines);
  if (value === undefined) {
    return NO_CLAMP;
  }
  return {
    display: '-webkit-box',
    overflow: 'hidden',
    WebkitLineClamp: value,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- `-webkit-line-clamp` works only in a vertical `-webkit-box`, which every browser still supports.
    WebkitBoxOrient: 'vertical',
  };
}
