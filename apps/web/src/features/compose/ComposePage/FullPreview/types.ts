import type { DEVICE_OPTIONS } from '../../constants/texts';

/** Device that the full preview draws the posts for: a computer, or a phone. */
export type PreviewDevice = (typeof DEVICE_OPTIONS)[number]['value'];
