import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FIELD_MIN_WIDTH } from './constants';

/** Grid of the fields, then the error of the card. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Fields side by side while they fit, from the Profile mockup. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(min(${FIELD_MIN_WIDTH}, 100%), 1fr))`,
  gap: vars.space[3],
});
