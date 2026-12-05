import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../styles/media';
import { ACCOUNT_CHIP_MIN_WIDTH } from './constants';

/**
 * Grid of the account chips, as many per row as fit, 10 px apart. On a phone, one row that
 * scrolls sideways, as in the MobileCompose mockup, 8 px apart; its 4 px of room, taken back by
 * its margin, keep the ring of the focus in sight.
 */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${ACCOUNT_CHIP_MIN_WIDTH}, 1fr))`,
  gap: vars.space[3],
  '@media': {
    [PHONE_MEDIA]: {
      display: 'flex',
      gap: vars.space[2],
      margin: `calc(-1 * ${vars.space[1]})`,
      padding: vars.space[1],
      overflowX: 'auto',
    },
  },
});

/** A chip, as wide as its text on the row of a phone. */
export const chip = style({
  '@media': {
    [PHONE_MEDIA]: { flex: 'none' },
  },
});
