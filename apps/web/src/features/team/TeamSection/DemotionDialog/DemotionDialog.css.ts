import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** « Devenir rédacteur », outlined in the danger colors as in the mockup, which no variant offers. */
export const confirm = style({
  borderColor: vars.color.dangerStrong,
  color: vars.color.danger,
});
