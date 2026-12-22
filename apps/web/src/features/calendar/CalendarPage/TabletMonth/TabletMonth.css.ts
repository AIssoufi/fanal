import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT, MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../../../styles/media';
import { DAYS_PER_WEEK } from '../../constants/calendar';
import { TABLET_DAY_MIN_HEIGHT_PX } from './constants';

/** Seven columns of the same width. */
const WEEK_COLUMNS = `repeat(${String(DAYS_PER_WEEK)}, minmax(0, 1fr))`;

/** Card of the month, as wide as the page. */
export const grid = style({
  overflow: 'hidden',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** Heads of the columns, « LUN. » to « DIM. ». */
export const weekdays = style({
  display: 'grid',
  gridTemplateColumns: WEEK_COLUMNS,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Head of a column; its 10 px by 8 px of room take `space[3]` and `space[2]`. */
export const weekday = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  padding: `${vars.space[3]} ${vars.space[2]}`,
  color: vars.color.inkMuted,
});

/** Days of the month, by week. */
export const days = style({
  display: 'grid',
  gridTemplateColumns: WEEK_COLUMNS,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A cell of the month, with the lines between the days. */
export const cell = style({
  display: 'flex',
  minHeight: `${String(TABLET_DAY_MIN_HEIGHT_PX)}px`,
  boxSizing: 'border-box',
  borderRight: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  background: vars.color.surface,
  transition: `background-color ${vars.motion.fast} ${vars.motion.ease}, box-shadow ${vars.motion.fast} ${vars.motion.ease}`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { transition: 'none' },
  },
});

/** A day of the weeks around the month, on the muted surface, which cannot be chosen. */
export const otherMonthCell = style({
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[2],
  background: vars.color.surfaceMuted,
});

/**
 * A day of the month, a button that chooses it: its number above its posts. The hidden text of its
 * date stays inside it.
 */
export const day = style({
  position: 'relative',
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
  padding: vars.space[2],
  border: 0,
  background: 'none',
  font: 'inherit',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    // The day chosen takes the color of a selection (decisions of 6 December 2026).
    '&[aria-pressed="true"]': { background: vars.color.accentTint },
  },
});

/** The event of the kit, as wide as its day. */
export const event = style({
  flex: 1,
  minWidth: 0,
});

/** A day that does not take the post held. */
export const closedCell = style({ background: vars.color.surfaceSunken });

/** The day aimed at, which takes the post. */
export const targetCell = style({
  background: vars.color.accentTint,
  boxShadow: `inset 0 0 0 ${MOVE_OUTLINE_WIDTH} ${vars.color.accent}`,
});

/** The day aimed at, which refuses the post. */
export const refusedCell = style({
  background: vars.color.dangerTint,
  boxShadow: `inset 0 0 0 ${MOVE_OUTLINE_WIDTH} ${vars.color.dangerStrong}`,
});

/** Time that the post keeps on the day aimed at, as wide as a post of the day. */
export const preview = style({
  ...vars.text.micro,
  alignSelf: 'stretch',
  padding: `${vars.space[1]} ${vars.space[2]}`,
  border: `${MOVE_OUTLINE_WIDTH} dashed ${vars.color.accent}`,
  borderRadius: vars.radius.sm,
  background: vars.color.surface,
  color: vars.color.onAccentTint,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Why the day aimed at refuses the post. */
export const refusal = style({
  ...vars.text.micro,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Icon of the reason, 16 px. */
export const refusalIcon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});

/** Line of a post in its day. */
export const line = style({
  display: 'flex',
  alignSelf: 'stretch',
  minWidth: 0,
});
