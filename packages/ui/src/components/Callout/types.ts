import type { CALLOUT_TONES } from './constants';

/** Tone of a callout, one of {@link CALLOUT_TONES}. */
export type CalloutTone = (typeof CALLOUT_TONES)[number];
