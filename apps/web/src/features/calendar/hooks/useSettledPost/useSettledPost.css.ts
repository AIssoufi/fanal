import { vars } from '@fanal/tokens';
import { keyframes, style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../../../styles/media';
import { LANDING_X_VAR, LANDING_Y_VAR } from './constants';

/** From where the post was dropped to its place. */
const land = keyframes({
  from: { transform: `translate(var(${LANDING_X_VAR}), var(${LANDING_Y_VAR}))` },
});

/** A post that joins its place; with reduced motion, it is there at once. */
export const landing = style({
  position: 'relative',
  zIndex: 1,
  animation: `${land} ${vars.motion.base} ${vars.motion.ease}`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { animation: 'none' },
  },
});
