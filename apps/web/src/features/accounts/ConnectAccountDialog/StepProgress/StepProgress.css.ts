import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Thickness of the bars of the progress, 4 px as in the mockup. */
const BAR_HEIGHT = vars.space[1];

/** Bars side by side, 6 px apart, which takes the closest space, 8 px. */
export const progress = style({
  display: 'flex',
  gap: vars.space[2],
});

/** A bar of a step, rounded. */
const barBase = style({
  flex: 1,
  height: BAR_HEIGHT,
  borderRadius: vars.radius.xs,
});

/** Color of a bar: the accent for a step reached, the border color for one to come. */
export const bar = styleVariants({
  reached: [barBase, { background: vars.color.accent }],
  ahead: [barBase, { background: vars.color.border }],
});
