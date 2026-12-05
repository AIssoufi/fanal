import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { DESKTOP_MEDIA, TABLET_MEDIA } from '../../../styles/media';

/**
 * Column of the page, spaced by 16 px on a phone (MobileHome mockup), 20 px on a tablet
 * (TabletHome mockup) and 24 px on a desktop (Dashboard mockup). From a tablet, its room: 32 px
 * on top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: {
      gap: vars.space[5],
      padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}`,
    },
    [DESKTOP_MEDIA]: { gap: vars.space[6] },
  },
});
