import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { CHART_BASIS, TOP_POSTS_BASIS, UPDATING_OPACITY } from './constants';

/**
 * Column of the page: on a phone, 20 px of room on top and bottom and 16 px on the sides, its
 * parts 14 px apart (`space[4]`, MobileStats mockup); from a tablet, 32 px on top, 40 px on the
 * sides and 48 px at the bottom, which takes `space[10]`, its parts 24 px apart (Stats mockup).
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[5]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: {
      gap: vars.space[6],
      padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}`,
    },
  },
});

/** Figures of the period, dimmed while those of another period load. */
export const figures = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  selectors: {
    '&[aria-busy="true"]': { opacity: UPDATING_OPACITY },
  },
  '@media': {
    [TABLET_MEDIA]: { gap: vars.space[6] },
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

/** Most engaging posts, only from a tablet: the MobileStats mockup leaves them out. */
export const topPosts = style({
  display: 'none',
  flex: `2 1 ${TOP_POSTS_BASIS}`,
  minWidth: 0,
  '@media': {
    [TABLET_MEDIA]: { display: 'block' },
  },
});

/** Table by network, from a tablet. */
export const networkTable = style({
  display: 'none',
  '@media': {
    [TABLET_MEDIA]: { display: 'block' },
  },
});

/** List of the networks, in place of the table on a phone. */
export const networkList = style({
  '@media': {
    [TABLET_MEDIA]: { display: 'none' },
  },
});
