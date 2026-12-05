import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The round link, 44 px as its avatar; the focus ring of the app follows its shape. */
export const link = style({
  display: 'inline-flex',
  flex: 'none',
  borderRadius: vars.radius.full,
  textDecoration: 'none',
});
