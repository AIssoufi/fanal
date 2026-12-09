import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Margin of the « G » of Google, which adds to the gap of the button: the 12 px of the mockups. */
export const mark = style({
  marginRight: vars.space[1],
});
