import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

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
});

/** A day of the weeks around the month, on the muted surface, which cannot be chosen. */
export const otherMonthCell = style({
  padding: vars.space[2],
  background: vars.color.surfaceMuted,
});

/** A day of the month, a button that chooses it: its number above its posts. */
export const day = style({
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
    // The #F2F7F6 of the mockup has no token: the nearest one is the muted surface.
    '&[aria-pressed="true"]': { background: vars.color.surfaceMuted },
  },
});

/** The event of the kit, as wide as its day. */
export const event = style({
  alignSelf: 'stretch',
  minWidth: 0,
});
