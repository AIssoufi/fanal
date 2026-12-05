import { keyframes, style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from './media';

/** Length of a beat of the skeletons, as in the mockups. */
const PULSE_DURATION = '1.6s';

/** Opacity of the skeletons at the middle of a beat. */
const PULSE_LOW_OPACITY = 0.55;

/** A beat of the skeletons, which fade a little and come back. */
const pulse = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: PULSE_LOW_OPACITY },
});

/**
 * Beat of a skeleton bar while its data load, which stops when the user asks for less motion.
 * Compose it with the size and the color of the bar.
 */
export const skeletonPulse = style({
  animation: `${pulse} ${PULSE_DURATION} ease-in-out infinite`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { animation: 'none' },
  },
});
