import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PAST_WASH_OPACITY } from './constants';

/** Wash over the hours, or the row out of them, that have passed while a post is held. */
export const pastWash = style({
  position: 'absolute',
  inset: 0,
  background: vars.color.surfaceSunken,
  opacity: PAST_WASH_OPACITY,
});
