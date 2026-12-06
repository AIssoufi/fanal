import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import type { EventStatus } from '../../constants/postStatuses';
import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';

/**
 * Frame of a calendar event, by `status`.
 *
 * The `fn-status` class of the reference CSS, without its 180 px maximum width, which has no
 * token: the calendar cell sets the width. « À valider » takes the warning tint of the status pill.
 */
export const eventRecipe = recipe({
  base: {
    display: 'inline-flex',
    flexDirection: 'column',
    gap: vars.space[1],
    minWidth: 0,
    padding: vars.space[2],
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.sm,
    background: vars.color.ground,
  },
  variants: {
    status: {
      published: {},
      scheduled: {
        borderColor: vars.color.accentTint,
        background: vars.color.accentTint,
      },
      draft: {
        borderStyle: 'dashed',
        borderColor: vars.color.draftBorder,
        background: vars.color.surface,
      },
      failed: {
        borderColor: vars.color.dangerTint,
        background: vars.color.dangerTint,
      },
      pending_review: {
        borderColor: vars.color.warningTint,
        background: vars.color.warningTint,
      },
    } satisfies Record<EventStatus, object>,
    /**
     * The short form of the week, from the CalendarWeek mockup: 5 px by 7 px of padding and 2 px
     * between the time and the title take `space[1]` and `space[2]`, the nearest tokens.
     */
    compact: {
      true: {
        overflow: 'hidden',
        padding: `${vars.space[1]} ${vars.space[2]}`,
      },
      false: {},
    },
  },
});

/** Time and state line of an event, in the `micro` style, by `status`. */
export const metaRecipe = recipe({
  base: {
    ...vars.text.micro,
    color: vars.color.inkMuted,
  },
  variants: {
    status: {
      published: {},
      scheduled: { color: vars.color.onAccentTint },
      draft: {},
      failed: { color: vars.color.danger },
      pending_review: { color: vars.color.onWarningTint },
    } satisfies Record<EventStatus, object>,
  },
});

/** Title of the post, in the `caption` style at semibold weight. */
export const title = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** Title of the short form, on one line, cut by an ellipsis. */
export const compactTitle = style({
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Row of the network badges of an event. */
export const networks = style({
  display: 'flex',
  gap: vars.space[1],
});
