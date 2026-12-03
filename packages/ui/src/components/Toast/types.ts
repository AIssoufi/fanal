import type { TOAST_TONES } from './constants';

/** Tone of a toast, one of {@link TOAST_TONES}. */
export type ToastTone = (typeof TOAST_TONES)[number];
