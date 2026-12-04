import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';

/**
 * Column of the page, spaced by 20 px as in the Calendar mockup. From a tablet, its room: 32 px
 * on top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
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

/** « Mois précédent », « Aujourd’hui » and « Mois suivant », side by side. */
export const navigation = style({
  display: 'flex',
  gap: vars.space[1],
});

/** The grid and the summary, side by side on a wide screen. */
export const body = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[5],
});
