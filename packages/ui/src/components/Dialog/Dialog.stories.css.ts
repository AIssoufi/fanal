import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Column of the fields of a dialog story. */
export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});
