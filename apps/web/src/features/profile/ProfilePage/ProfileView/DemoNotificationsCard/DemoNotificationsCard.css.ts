import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Why no e-mail leaves the demo. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});
