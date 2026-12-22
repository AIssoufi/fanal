import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { keyframes, style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../../../../styles/media';
import { ARROW_HOLD_MS } from '../../../constants/drag';
import { OUTLINE_LENGTH } from './constants';

/** From no outline to a full one. */
const fill = keyframes({
  from: { strokeDashoffset: OUTLINE_LENGTH },
  to: { strokeDashoffset: 0 },
});

/** Outline over the border of the arrow, full once the page turns; full at once with less motion. */
export const outline = style({
  position: 'absolute',
  inset: `-${BORDER_WIDTH}`,
  stroke: vars.color.accent,
  strokeDasharray: OUTLINE_LENGTH,
  animation: `${fill} ${String(ARROW_HOLD_MS)}ms linear`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { animation: 'none' },
  },
});
