import { vars } from '@fanal/tokens';
import type { EventStatus } from '@fanal/ui';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { TIME_WIDTH } from './constants';

/**
 * Time and texts of a post; its 12 px by 14 px of room take `space[3]` and `space[4]`, the 14 px
 * between them `space[4]`.
 */
export const content = style({
  display: 'flex',
  flex: 1,
  alignItems: 'center',
  gap: vars.space[4],
  minWidth: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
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

/** Line of a post being saved: its mark, then « Enregistrement… ». */
export const savingLine = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
});

/** Mark of a post being saved, 12 px. */
export const savingMark = style({
  flex: 'none',
  width: vars.space[3],
  height: vars.space[3],
  color: vars.color.accent,
});

/** State and networks of a post. */
export const metaRecipe = recipe({
  base: {
    ...vars.text.caption,
    color: vars.color.inkMuted,
  },
  variants: { status: STATE_COLORS },
});

/** Texts of the place that a post held leaves, muted; last, to win over the color of the state. */
export const leftText = style({ color: vars.color.inkMuted });
