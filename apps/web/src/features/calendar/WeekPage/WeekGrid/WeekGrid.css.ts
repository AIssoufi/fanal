import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { HOUR_HEIGHT_PX, LAST_HOUR, FIRST_HOUR } from '../../constants/calendar';
import { HOURS_WIDTH_PX, WEEK_GRID_MIN_WIDTH_PX } from './constants';

/** Height of the hours of a day, 672 px from 08:00 to 20:00. */
const DAY_HEIGHT = `${String((LAST_HOUR - FIRST_HOUR) * HOUR_HEIGHT_PX)}px`;

/** Width of the column of the hours. */
const HOURS_WIDTH = `${String(HOURS_WIDTH_PX)}px`;

/**
 * Card of the week, at least as wide as its content: the detail goes under it when the page has
 * no room for both, and the week scrolls sideways on a narrower screen. It holds the hidden names
 * of the days, placed out of the flow, so that they scroll with it rather than widen the page.
 */
export const grid = style({
  position: 'relative',
  flex: `3 1 ${String(WEEK_GRID_MIN_WIDTH_PX)}px`,
  minWidth: 0,
  overflowX: 'auto',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** Content of the week, at its narrowest width. */
export const content = style({
  minWidth: `${String(WEEK_GRID_MIN_WIDTH_PX)}px`,
});

/** Heads of the days, after the corner above the hours. */
export const heads = style({
  display: 'flex',
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Corner above the hours. */
export const corner = style({
  flex: 'none',
  width: HOURS_WIDTH,
});

/** Head of a day: its short weekday above its number. */
export const head = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[1],
  padding: `${vars.space[3]} ${vars.space[2]}`,
  borderLeft: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** « jeu. ». */
export const weekday = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});

/** « 3 », a disc on the accent color for today; the 30 px of the mockup take `badgeMd`. */
export const dayNumber = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.bold,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: vars.size.badgeMd,
  height: vars.size.badgeMd,
  boxSizing: 'border-box',
  paddingInline: vars.space[2],
  borderRadius: vars.radius.full,
  color: vars.color.ink,
});

/** Number of today. */
export const todayNumber = style({
  background: vars.color.accent,
  color: vars.color.onAccent,
});

/** The hours, then the days. */
export const body = style({
  display: 'flex',
});

/** Column of the hours. */
export const hours = style({
  flex: 'none',
  display: 'flex',
  flexDirection: 'column',
  width: HOURS_WIDTH,
});

/** A name in the column of the hours, at the top right of its row. */
const hourLabel = style({
  ...vars.text.micro,
  fontWeight: FONT_WEIGHT.regular,
  flex: 'none',
  boxSizing: 'border-box',
  paddingTop: vars.space[1],
  paddingRight: vars.space[2],
  textAlign: 'right',
  color: vars.color.inkMuted,
});

/** « 08:00 », at the top of its hour. */
export const hour = style([hourLabel, { height: `${String(HOUR_HEIGHT_PX)}px` }]);

/**
 * « Avant 8 h », at the top of its row like an hour, which may break before « 8 h » in the column
 * of the hours. Its height, that of its row, comes from the posts of the week.
 */
export const offHoursLabel = hourLabel;

/** The seven days, side by side. */
export const days = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A day: its row before the hours, its hours, then its row after them. */
export const day = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  borderLeft: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Hours of a day, ruled by hour, which its posts sit on. */
export const dayHours = style({
  position: 'relative',
  flex: 'none',
  height: DAY_HEIGHT,
  background: `repeating-linear-gradient(to bottom, transparent 0 ${String(HOUR_HEIGHT_PX - 1)}px, ${vars.color.surfaceSunken} ${String(HOUR_HEIGHT_PX - 1)}px ${String(HOUR_HEIGHT_PX)}px)`,
});

/** Line of the time it is, across the day of today. */
export const nowLine = style({
  position: 'absolute',
  left: 0,
  right: 0,
  height: BORDER_WIDTH_STRONG,
  background: vars.color.dangerStrong,
  pointerEvents: 'none',
});
