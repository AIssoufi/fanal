import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Navigation-colored backdrop, to show the mark as it appears in the sidebar. */
export const navBackdrop = style({
  display: 'inline-flex',
  padding: vars.space[4],
  borderRadius: vars.radius.md,
  background: vars.color.nav,
});
