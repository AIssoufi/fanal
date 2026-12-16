import { DECLARED_VARIABLE_PATTERN, USED_VARIABLE_PATTERN } from '../constants.ts';

/** Parameters of {@link collectCaptures}. */
interface CollectCapturesParams {
  /** Text to search. */
  text: string;
  /** Pattern with the `g` flag and one capture group. */
  pattern: RegExp;
}

/**
 * Collects the first capture group of every match of a global pattern.
 *
 * @returns The distinct captures, in order of appearance.
 */
function collectCaptures({ text, pattern }: CollectCapturesParams): Set<string> {
  return new Set(Array.from(text.matchAll(pattern), (match) => match[1] ?? ''));
}

/**
 * Lists the CSS custom properties that a style sheet reads with `var()` but never declares.
 *
 * In the CSS of an app built with `@fanal/ui` and `@fanal/tokens`, the components read the
 * variables that the theme declares: one left undeclared means the two builds gave the theme
 * contract different names, and every color or size that reads it falls back to nothing.
 *
 * @param css - The whole style sheet, minified or not.
 * @returns The undeclared properties, sorted, such as `['--abc12']`; empty when all are declared.
 * @example findUndefinedCssVariables('a{color:var(--ink)}') // ['--ink']
 */
export function findUndefinedCssVariables(css: string): string[] {
  const used = collectCaptures({ text: css, pattern: USED_VARIABLE_PATTERN });
  const declared = collectCaptures({ text: css, pattern: DECLARED_VARIABLE_PATTERN });

  return [...used].filter((name) => !declared.has(name)).sort();
}
