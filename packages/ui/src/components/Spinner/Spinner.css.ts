import { vars } from '@fanal/tokens';
import { keyframes, style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../styles/constants';
import { SPIN_DURATION } from './constants';

/** A full turn of the arc. */
const spin = keyframes({
  from: { transform: 'rotate(0deg)' },
  to: { transform: 'rotate(360deg)' },
});

/**
 * Loading mark, 16 px (the 18 px of the mockups on the space scale), in the color of the text
 * around it. It turns unless the user asks for less motion: the arc then stays still.
 */
export const spinner = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
  animation: `${spin} ${SPIN_DURATION} linear infinite`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { animation: 'none' },
  },
});
