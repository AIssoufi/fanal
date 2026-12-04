import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';

/**
 * Column of the page, its sections 24 px apart as in the Accounts mockup. From a tablet, its room:
 * 32 px on top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: { padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}` },
  },
});
