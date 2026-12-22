import { vars } from '@fanal/tokens';
import { MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The row held, as wide as it was, with the outline and the shadow of a post held. */
export const row = style({
  flex: 1,
  boxSizing: 'border-box',
  minWidth: 0,
  outline: `${MOVE_OUTLINE_WIDTH} solid ${vars.color.accent}`,
  outlineOffset: `-${MOVE_OUTLINE_WIDTH}`,
  boxShadow: vars.shadow.dialog,
});
