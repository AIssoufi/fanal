import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { CHART_BASIS, TOP_POSTS_BASIS, UPDATING_OPACITY } from './constants';

/**
 * Column of the page, spaced by 24 px as in the Stats mockup. From a tablet, its room: 32 px on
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

/** Figures of the period, dimmed while those of another period load. */
export const figures = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  selectors: {
    '&[aria-busy="true"]': { opacity: UPDATING_OPACITY },
  },
});

/** Chart and most engaging posts side by side, which wrap on a narrow screen. */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
});

/** Chart, the wider of the two. */
export const chart = style({
  flex: `3 1 ${CHART_BASIS}`,
  minWidth: 0,
});

/** Most engaging posts. */
export const topPosts = style({
  flex: `2 1 ${TOP_POSTS_BASIS}`,
  minWidth: 0,
});
