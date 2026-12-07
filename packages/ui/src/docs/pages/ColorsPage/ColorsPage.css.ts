import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../../../styles/constants';
import { COLOR_GRID_COLUMNS } from './constants';

/** The themes under the lede: a square of each theme and its name. */
export const legend = style({
  display: 'flex',
  gap: vars.space[4],
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** One theme of the legend. */
export const legendItem = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
});

/** Square of the page background of a theme. */
export const legendSwatch = style({
  width: vars.space[4],
  height: vars.space[4],
  borderRadius: vars.radius.xs,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** A group of colors: its title, then its cards. */
export const group = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Title of a group. */
export const groupTitle = style({
  ...vars.text.title,
  margin: 0,
});

/** The cards of a group, four by row. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(${String(COLOR_GRID_COLUMNS)}, minmax(0, 1fr))`,
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
