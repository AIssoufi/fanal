import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { ASIDE_COLUMN_BASIS, POSTS_COLUMN_BASIS } from './constants';

/**
 * Column of the page, spaced by 24 px as in the Dashboard mockup. From a tablet, its room: 32 px
 * on top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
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

/** Columns under the figures, 24 px apart, which wrap on a narrow screen. */
export const columns = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
});

/** Column of the posts, « Aujourd’hui » then « Cette semaine », 20 px apart. */
export const posts = style({
  display: 'flex',
  flex: `3 1 ${POSTS_COLUMN_BASIS}`,
  flexDirection: 'column',
  gap: vars.space[5],
  minWidth: 0,
});

/** Column on the right, « À valider », « Comptes » and « Conseil », 16 px apart. */
export const aside = style({
  display: 'flex',
  flex: `2 1 ${ASIDE_COLUMN_BASIS}`,
  flexDirection: 'column',
  gap: vars.space[4],
  minWidth: 0,
});
