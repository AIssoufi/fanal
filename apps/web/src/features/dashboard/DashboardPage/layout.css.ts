import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { ASIDE_COLUMN_BASIS, POSTS_COLUMN_BASIS } from './constants';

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
