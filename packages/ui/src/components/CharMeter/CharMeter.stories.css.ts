import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Width of a thread message, so that the gauge has room to fill. */
export const frame = style({
  width: vars.size.sidebarWidth,
});
