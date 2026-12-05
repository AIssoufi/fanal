import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import type { PostStatus } from '@fanal/ui';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { TIME_WIDTH } from './constants';

/** Posts of the day, 10 px apart (`space[3]`). */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/**
 * A post, a link to its week, in the colors of its state as the events of the calendar; its 12 px
 * by 14 px of room take `space[3]` and `space[4]`, the 14 px between its time and its texts
 * `space[4]`.
 */
export const entryRecipe = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[4],
    padding: `${vars.space[3]} ${vars.space[4]}`,
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    background: vars.color.ground,
    color: vars.color.ink,
    textDecoration: 'none',
  },
  variants: {
    status: {
      published: {},
      scheduled: { borderColor: vars.color.accentTint, background: vars.color.accentTint },
      draft: {
        borderStyle: 'dashed',
        borderColor: vars.color.draftBorder,
        background: vars.color.surface,
      },
      failed: { borderColor: vars.color.dangerTint, background: vars.color.dangerTint },
    } satisfies Record<PostStatus, object>,
  },
});

/** Color of the time and of the line of a post, by state. */
const STATE_COLORS = {
  published: {},
  scheduled: { color: vars.color.onAccentTint },
  draft: {},
  failed: { color: vars.color.danger },
} satisfies Record<PostStatus, object>;

/** Time of a post; the 16 px of the mockup take the `title` style, in the display family. */
export const timeRecipe = recipe({
  base: {
    ...vars.text.title,
    fontFamily: vars.text.displayMd.fontFamily,
    flex: 'none',
    width: TIME_WIDTH,
    color: vars.color.inkMuted,
  },
  variants: { status: STATE_COLORS },
});

/** Title and line of a post; the 2 px between them take `space[1]`. */
export const texts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Title of a post. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
});

/** State and networks of a post. */
export const metaRecipe = recipe({
  base: {
    ...vars.text.caption,
    color: vars.color.inkMuted,
  },
  variants: { status: STATE_COLORS },
});

/** « Rien de prévu ce jour-là. », in a dashed frame; its 16 px of room take `space[4]`. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: vars.space[4],
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  color: vars.color.inkMuted,
  textAlign: 'center',
});
