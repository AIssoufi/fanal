import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { ASIDE_COLUMN_BASIS, POST_COLUMN_BASIS } from './constants';

/**
 * Column of the page, spaced by 24 px as in the Review mockup. From a tablet, its room: 32 px on
 * top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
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

/** The post, then the decision and the history, side by side when the room allows. */
export const columns = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
});

/** Column of the post. */
export const main = style({
  flex: `3 1 ${POST_COLUMN_BASIS}`,
  minWidth: 0,
});

/** Column of the decision and the history, 16 px apart. */
export const aside = style({
  flex: `2 1 ${ASIDE_COLUMN_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});
