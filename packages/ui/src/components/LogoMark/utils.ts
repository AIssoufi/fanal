import * as styles from './LogoMark.css';

/** Background the Fanal mark sits on: `default` for pages, `nav` for the navigation bar. */
export type LogoMarkTone = keyof typeof styles.frame;

/**
 * Returns the outline class of a tone, falling back to the page tone for a value that only
 * exists at runtime, so the outline never disappears.
 *
 * @param tone Tone asked by the caller, possibly unknown.
 * @returns The class of the outline paths.
 */
export function getFrameClass(tone: unknown): string {
  const isKnownTone = typeof tone === 'string' && Object.hasOwn(styles.frame, tone);
  return isKnownTone ? styles.frame[tone as LogoMarkTone] : styles.frame.default;
}

/**
 * Tells whether the lantern is unlit. Only an explicit `false` puts the light out, so a missing
 * or odd value keeps the brand mark.
 *
 * @param lit Value of the `lit` prop, possibly not a boolean.
 * @returns Whether to draw the unlit lantern.
 */
export function isUnlit(lit: unknown): boolean {
  return lit === false;
}
