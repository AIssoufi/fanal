import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The arrows around « Aujourd’hui », side by side, 4 px apart as in the Calendar mockup. */
export const navigation = style({
  display: 'flex',
  gap: vars.space[1],
});
