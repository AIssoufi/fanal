import { vars } from '@fanal/tokens';
import type { EventMoveState, EventStatus } from '@fanal/ui';
import { BORDER_WIDTH, MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { HOVER_MEDIA } from './constants';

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
    /** Step of the move of the post to another date. */
    moveState: {
      lifted: {},
      left: {
        borderStyle: 'dashed',
        borderColor: vars.color.inkMuted,
        background: vars.color.surfaceSunken,
      },
      saving: {},
      moved: {
        outline: `${MOVE_OUTLINE_WIDTH} solid ${vars.color.accent}`,
        outlineOffset: `-${MOVE_OUTLINE_WIDTH}`,
      },
    } satisfies Record<EventMoveState, object>,
  },
});

/** Link of a post to its week, over the whole room that « Déplacer » leaves. */
export const link = style({
  display: 'flex',
  flex: 1,
  minWidth: 0,
  borderRadius: vars.radius.lg,
  color: 'inherit',
  textDecoration: 'none',
});

/** « Déplacer » of a post, 8 px from the edge of its card. */
export const move = style({
  flex: 'none',
  marginInlineEnd: vars.space[2],
});

/** A post that may be dragged, under a mouse. */
export const movableLink = style({
  '@media': {
    [HOVER_MEDIA]: { cursor: 'grab' },
  },
});
