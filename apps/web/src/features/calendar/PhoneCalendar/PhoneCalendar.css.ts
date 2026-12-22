import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The page: the header of the week above the day chosen. */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
});

/**
 * Header of the week, on the surface across the screen: its 20 px by 16 px of room, 14 px at the
 * bottom, take `space[5]` and `space[4]`, its 12 px gap `space[3]`.
 */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: `${vars.space[5]} ${vars.space[4]} ${vars.space[4]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/**
 * The header while a post is held: it stays on screen, above the posts, so that the days of the week
 * can be aimed at from the end of a long day.
 */
export const heldHeader = style({
  position: 'sticky',
  top: 0,
  zIndex: 1,
});

/** The month and the arrows of the weeks. */
export const titleRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
});

/** « Décembre 2026 », in the `display-md` style. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  color: vars.color.ink,
});

/** The two arrows, 4 px apart (`space[1]`). */
export const arrows = style({
  display: 'flex',
  gap: vars.space[1],
});

/** The day chosen; its 16 px of room take `space[4]`, the 10 px between its posts `space[3]`. */
export const day = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
});

/** « Aujourd’hui, jeudi 3 décembre », 15 px in semibold. */
export const dayTitle = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.inkSoft,
  selectors: {
    // Focused by a script once a post left the day: it is not a control.
    '&:focus': { outline: 'none' },
  },
});

/**
 * A day without posts, in a dashed frame: its 32 px by 16 px of room take `space[8]` and
 * `space[4]`, its 10 px gap `space[3]`.
 */
export const empty = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[8]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.xl,
  textAlign: 'center',
});

/** « Rien de prévu ce jour-là », 15 px in semibold. */
export const emptyTitle = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.ink,
});
