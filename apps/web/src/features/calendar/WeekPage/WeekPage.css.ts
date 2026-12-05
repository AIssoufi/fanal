import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA, TABLET_MEDIA } from '../../../styles/media';

/**
 * Column of the page, spaced by 20 px as in the CalendarWeek mockup. From a tablet, its room:
 * 32 px on top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: { padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}` },
  },
});

/** The week and the detail, side by side on a wide screen; one under the other on a phone. */
export const body = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[5],
  '@media': {
    [PHONE_MEDIA]: { flexDirection: 'column', alignItems: 'stretch' },
  },
});
