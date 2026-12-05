import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { FIGURE_MIN_WIDTH } from './constants';

/** Grid of the four figures, which wraps on a narrow screen. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(${FIGURE_MIN_WIDTH}, 1fr))`,
  gap: vars.space[4],
  margin: 0,
});

/** Card of one figure: 20 px of room on top and bottom, 22 px on the sides (`space[6]`). */
export const figure = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[5]} ${vars.space[6]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** What the figure counts. */
export const label = style({
  ...vars.text.label,
  color: vars.color.inkSoft,
});

/** The figure. */
export const value = style({
  ...vars.text.displayLg,
  margin: 0,
});

/** How to read the figure. */
export const hint = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
});
