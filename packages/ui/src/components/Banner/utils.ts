import { BANNER_TONES } from './constants';
import type { BannerTone } from './types';

/** Tone of a banner whose tone is missing or unknown: the state the user should know about. */
const FALLBACK_TONE: BannerTone = 'notice';

/**
 * Tells whether a value is one of the banner tones.
 *
 * @param value Value to check, possibly from outside TypeScript.
 * @returns Whether the value is a {@link BannerTone}.
 */
export function isBannerTone(value: unknown): value is BannerTone {
  return BANNER_TONES.some((tone) => tone === value);
}

/**
 * Returns the tone a banner shows: the given one when it exists, `notice` otherwise, so a banner
 * with an odd tone stays readable.
 *
 * @param tone Tone asked by the caller, possibly unknown.
 * @returns A known tone.
 */
export function getBannerTone(tone: unknown): BannerTone {
  return isBannerTone(tone) ? tone : FALLBACK_TONE;
}
