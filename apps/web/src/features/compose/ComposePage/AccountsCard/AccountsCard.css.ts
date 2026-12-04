import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { ACCOUNT_CHIP_MIN_WIDTH } from './constants';

/** Grid of the account chips, as many per row as fit, 10 px apart. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${ACCOUNT_CHIP_MIN_WIDTH}, 1fr))`,
  gap: vars.space[3],
});
