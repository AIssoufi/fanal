import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Page without navigation, as high as the screen, on the ground color. */
export const layout = style({
  minHeight: '100dvh',
  background: vars.color.ground,
});
