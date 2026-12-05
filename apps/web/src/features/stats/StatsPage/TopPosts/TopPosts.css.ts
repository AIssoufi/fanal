import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/** Ranked list of the posts. */
export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** One post: its rank, its name and details, then its interactions. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[3]} 0`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Round rank, the first one in the signal yellow, as in the mockup. */
export const rankRecipe = recipe({
  base: {
    ...vars.text.caption,
    flex: 'none',
    width: vars.size.badgeMd,
    height: vars.size.badgeMd,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: vars.radius.full,
    fontWeight: FONT_WEIGHT.bold,
    color: vars.color.ink,
    background: vars.color.surfaceSunken,
  },
  variants: {
    first: {
      true: { color: vars.color.onSignal, background: vars.color.signal },
      false: {},
    },
  },
});

/** Name and details of the post. */
export const text = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** Name of the post, cut with an ellipsis on one line. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

/** Network and day of the post. */
export const details = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Interactions of the post. */
export const value = style({
  ...vars.text.body,
  flex: 'none',
  fontWeight: FONT_WEIGHT.bold,
});

/** Text of a period without post. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
