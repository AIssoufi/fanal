import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { SUMMARY_MIN_WIDTH_PX } from './constants';

/** Column of the summary, on the right of the grid, under it on a narrow screen. */
export const summary = style({
  flex: `1 1 ${String(SUMMARY_MIN_WIDTH_PX)}px`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** The three counters, side by side. */
export const counters = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: vars.space[3],
});

/** A counter, its figure above its label. */
export const counter = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** List of « À venir ». */
export const upcoming = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** An upcoming post, its day on the left. */
export const upcomingItem = style({
  display: 'flex',
  gap: vars.space[3],
  paddingBlock: vars.space[3],
  borderTop: `1px solid ${vars.color.surfaceSunken}`,
});

/** Day of an upcoming post, its short weekday above its number. */
export const upcomingDay = style({
  flex: 'none',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  paddingBlock: vars.space[2],
  borderRadius: vars.radius.md,
  background: vars.color.ground,
});

/** « jeu. ». */
export const upcomingWeekday = style({
  ...vars.text.micro,
  color: vars.color.inkMuted,
});

/** « 3 ». */
export const upcomingNumber = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.bold,
});

/** Title and meta of an upcoming post. */
export const upcomingText = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** Title of an upcoming post, cut on one line. */
export const upcomingTitle = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** « 12 h 00 · LinkedIn ». */
export const upcomingMeta = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** « À venir » without a post. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
