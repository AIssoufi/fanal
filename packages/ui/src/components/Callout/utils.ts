import { CALLOUT_TONES } from './constants';
import type { CalloutTone } from './types';

/** Tone of a callout whose tone is missing or unknown: a failure, the common use. */
const FALLBACK_TONE: CalloutTone = 'danger';

/**
 * Tells whether a value is one of the callout tones.
 *
 * @param value Value to check, possibly from outside TypeScript.
 * @returns Whether the value is a {@link CalloutTone}.
 */
export function isCalloutTone(value: unknown): value is CalloutTone {
  return CALLOUT_TONES.some((tone) => tone === value);
}

/**
 * Returns the tone a callout shows: the given one when it exists, `danger` otherwise, so a
 * failure with an odd tone is still announced.
 *
 * @param tone Tone asked by the caller, possibly unknown.
 * @returns A known tone.
 */
export function getCalloutTone(tone: unknown): CalloutTone {
  return isCalloutTone(tone) ? tone : FALLBACK_TONE;
}

/**
 * Tells whether a value is a text with something to show, not only blanks.
 *
 * @param value Message or title of a callout, possibly missing.
 * @returns Whether it is a string with a character other than a blank.
 */
export function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}
