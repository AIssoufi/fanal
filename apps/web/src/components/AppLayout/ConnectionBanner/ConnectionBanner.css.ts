import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Banner above the page, in line with the room around the page content. */
export const banner = style({
  marginTop: vars.space[6],
  marginInline: vars.space[8],
});
