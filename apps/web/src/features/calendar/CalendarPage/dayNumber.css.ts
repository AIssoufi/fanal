import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Number of a day, a disc on the accent color for today. */
export const dayNumber = style({
  ...vars.text.label,
  alignSelf: 'flex-start',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: vars.size.badgeSm,
  height: vars.size.badgeSm,
  boxSizing: 'border-box',
  paddingInline: vars.space[2],
  borderRadius: vars.radius.full,
  color: vars.color.ink,
});

/** Number of a day of the weeks around the month. */
export const otherMonthNumber = style({
  color: vars.color.inkMuted,
});

/** Number of today. */
export const todayNumber = style({
  background: vars.color.accent,
  color: vars.color.onAccent,
});
