import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { DAY_WIDTH } from '../constants';

/** "Tout le calendrier", a link of the mockups at the size of a label. */
export const calendarLink = style({
  ...vars.text.label,
  color: vars.color.accent,
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
  },
});

/** Posts of the week, each under a line. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A post; the 14 px of the mockup take `space[4]`. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} 0`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Box of the day, on the ground of the page; its 6 px take `space[2]`. */
export const day = style({
  display: 'flex',
  flex: 'none',
  flexDirection: 'column',
  alignItems: 'center',
  width: DAY_WIDTH,
  padding: `${vars.space[2]} 0`,
  borderRadius: vars.radius.md,
  background: vars.color.ground,
});

/** Short weekday, « jeu. ». */
export const weekday = style({
  ...vars.text.micro,
  color: vars.color.inkMuted,
});

/** Day of the month, « 3 », in the `title` style made bold, as the mockup. */
export const dayNumber = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.bold,
  color: vars.color.ink,
});

/** Title and line of the post; the 2 px between them take `space[1]`. */
export const texts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Title of the post, on one line, cut with an ellipsis. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  overflow: 'hidden',
  color: vars.color.ink,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Time and networks of the post. */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** State of the post, which keeps its width. */
export const pill = style({
  flex: 'none',
});

/** The week without a post. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
