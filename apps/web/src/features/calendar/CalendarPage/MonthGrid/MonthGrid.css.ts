import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT, MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../../../styles/media';
import { DAYS_PER_WEEK } from '../../constants/calendar';
import { DAY_MIN_HEIGHT_PX, MONTH_GRID_MIN_WIDTH_PX } from './constants';

/** Seven columns of the same width. */
const WEEK_COLUMNS = `repeat(${String(DAYS_PER_WEEK)}, minmax(0, 1fr))`;

/**
 * Card of the grid, at least as wide as its content: the summary goes under it when the page has
 * no room for both, and the grid scrolls sideways on a narrower screen. It holds the hidden names
 * of the days, placed out of the flow, so that they scroll with it rather than widen the page.
 */
export const grid = style({
  position: 'relative',
  flex: `3 1 ${String(MONTH_GRID_MIN_WIDTH_PX)}px`,
  minWidth: 0,
  overflowX: 'auto',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** Content of the grid, at its narrowest width. */
export const content = style({
  minWidth: `${String(MONTH_GRID_MIN_WIDTH_PX)}px`,
});

/** Heads of the columns, « LUN. » to « DIM. ». */
export const weekdays = style({
  display: 'grid',
  gridTemplateColumns: WEEK_COLUMNS,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Head of a column. */
export const weekday = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  padding: vars.space[3],
  color: vars.color.inkMuted,
});

/** Days of the grid, by week. */
export const days = style({
  display: 'grid',
  gridTemplateColumns: WEEK_COLUMNS,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A day, its number above its posts. */
export const day = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  minHeight: `${String(DAY_MIN_HEIGHT_PX)}px`,
  boxSizing: 'border-box',
  padding: vars.space[2],
  borderRight: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  background: vars.color.surface,
  transition: `background-color ${vars.motion.fast} ${vars.motion.ease}, box-shadow ${vars.motion.fast} ${vars.motion.ease}`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { transition: 'none' },
  },
});

/** A day of the weeks around the month, on the muted surface. */
export const otherMonthDay = style({
  background: vars.color.surfaceMuted,
});

/** Posts of a day. */
export const events = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Link of a post, to the week of its day. */
export const eventLink = style({
  display: 'flex',
  color: 'inherit',
  textDecoration: 'none',
  borderRadius: vars.radius.sm,
});

/** The event of the kit, as wide as its day. */
export const event = style({
  flex: 1,
});

/** A day that does not take the post held. */
export const closedDay = style({
  background: vars.color.surfaceSunken,
});

/** The day aimed at, which takes the post. */
export const targetDay = style({
  background: vars.color.accentTint,
  boxShadow: `inset 0 0 0 ${MOVE_OUTLINE_WIDTH} ${vars.color.accent}`,
});

/** The day aimed at, which refuses the post. */
export const refusedDay = style({
  background: vars.color.dangerTint,
  boxShadow: `inset 0 0 0 ${MOVE_OUTLINE_WIDTH} ${vars.color.dangerStrong}`,
});

/** Time that the post keeps on the day aimed at. */
export const preview = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  padding: vars.space[2],
  border: `${MOVE_OUTLINE_WIDTH} dashed ${vars.color.accent}`,
  borderRadius: vars.radius.sm,
  background: vars.color.surface,
  color: vars.color.onAccentTint,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Why the day aimed at refuses the post. */
export const refusal = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Icon of the time or of the reason, 16 px. */
export const targetIcon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});
