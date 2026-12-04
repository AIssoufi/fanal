import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { HOUR_HEIGHT_PX, LAST_HOUR, FIRST_HOUR } from '../../constants/calendar';
import { HOURS_WIDTH_PX, WEEK_EVENT_HEIGHT_PX, WEEK_GRID_MIN_WIDTH_PX } from './constants';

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

/** « 08:00 », at the top right of its hour. */
export const hour = style({
  ...vars.text.micro,
  fontWeight: FONT_WEIGHT.regular,
  height: `${String(HOUR_HEIGHT_PX)}px`,
  boxSizing: 'border-box',
  paddingTop: vars.space[1],
  paddingRight: vars.space[2],
  textAlign: 'right',
  color: vars.color.inkMuted,
});

/** The seven days, side by side. */
export const days = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A day, ruled by hour, which its posts sit on. */
export const day = style({
  position: 'relative',
  flex: 1,
  minWidth: 0,
  height: DAY_HEIGHT,
  borderLeft: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  background: `repeating-linear-gradient(to bottom, transparent 0 ${String(HOUR_HEIGHT_PX - 1)}px, ${vars.color.surfaceSunken} ${String(HOUR_HEIGHT_PX - 1)}px ${String(HOUR_HEIGHT_PX)}px)`,
});

/** Posts of a day. */
export const events = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Place of a post, set by its time. */
export const eventItem = style({
  position: 'absolute',
  display: 'flex',
  height: `${String(WEEK_EVENT_HEIGHT_PX)}px`,
});

/** Button of a post, which details it. */
export const eventButton = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  padding: 0,
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'none',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
});

/** The event of the kit, as large as its place. */
export const event = style({
  flex: 1,
  minWidth: 0,
  boxSizing: 'border-box',
});

/** The post detailed, outlined on the accent color; the 2 px of the mockup take the strong width. */
export const selectedEvent = style({
  outline: `${BORDER_WIDTH_STRONG} solid ${vars.color.accent}`,
  outlineOffset: `calc(-1 * ${BORDER_WIDTH})`,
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
