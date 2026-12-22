import { vars } from '@fanal/tokens';
import type { EventStatus } from '@fanal/ui';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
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

/** A post, in the colors of its state as the events of the calendar: its link, then « Déplacer ». */
export const entryRecipe = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    background: vars.color.ground,
    color: vars.color.ink,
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
      pending_review: { borderColor: vars.color.warningTint, background: vars.color.warningTint },
    } satisfies Record<EventStatus, object>,
  },
});

/**
 * Link of a post to its week, over the whole room that « Déplacer » leaves; its 12 px by 14 px of
 * room take `space[3]` and `space[4]`, the 14 px between its time and its texts `space[4]`.
 */
export const link = style({
  display: 'flex',
  flex: 1,
  alignItems: 'center',
  gap: vars.space[4],
  minWidth: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  color: 'inherit',
  textDecoration: 'none',
});

/** « Déplacer » of a post, 8 px from the edge of its card. */
export const move = style({
  flex: 'none',
  marginInlineEnd: vars.space[2],
});

/** Color of the time and of the line of a post, by state. */
const STATE_COLORS = {
  published: {},
  scheduled: { color: vars.color.onAccentTint },
  draft: {},
  failed: { color: vars.color.danger },
  pending_review: { color: vars.color.onWarningTint },
} satisfies Record<EventStatus, object>;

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
