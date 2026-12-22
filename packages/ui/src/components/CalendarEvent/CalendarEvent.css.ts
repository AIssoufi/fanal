import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import type { EventStatus } from '../../constants/postStatuses';
import {
  BORDER_WIDTH,
  FONT_WEIGHT,
  MOVE_OUTLINE_WIDTH,
  REDUCED_MOTION_MEDIA,
} from '../../styles/constants';
import { HOVER_MEDIA } from './constants';
import type { EventMoveState } from './types';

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

/** An event that the user may drag: the accent border and the `grab` cursor under a mouse. */
export const movable = style({
  position: 'relative',
  transition: `border-color ${vars.motion.fast} ${vars.motion.ease}`,
  '@media': {
    [HOVER_MEDIA]: {
      cursor: 'grab',
      selectors: {
        '&:hover': { borderStyle: 'solid', borderColor: vars.color.accent },
      },
    },
    [REDUCED_MOTION_MEDIA]: { transition: 'none' },
  },
});

/**
 * Grip of an event, in its corner, shown under a mouse or with the keyboard focus around it. Its
 * background, that of the event, keeps it readable over a time and a state as wide as the event.
 */
export const grip = style({
  position: 'absolute',
  top: vars.space[2],
  right: vars.space[2],
  boxSizing: 'content-box',
  paddingLeft: vars.space[1],
  background: 'inherit',
  color: vars.color.inkMuted,
  opacity: 0,
  transition: `opacity ${vars.motion.fast} ${vars.motion.ease}`,
  selectors: {
    [`:focus-visible > ${movable} > &`]: { opacity: 1 },
  },
  '@media': {
    [HOVER_MEDIA]: {
      selectors: {
        [`${movable}:hover > &`]: { opacity: 1 },
      },
    },
    [REDUCED_MOTION_MEDIA]: { transition: 'none' },
  },
});

/** Accent outline drawn over the border, so that the event keeps its size. */
const accentOutline = {
  outline: `${MOVE_OUTLINE_WIDTH} solid ${vars.color.accent}`,
  outlineOffset: `-${MOVE_OUTLINE_WIDTH}`,
};

/** Look of an event, by step of its move to another date. */
export const moveStates = styleVariants({
  lifted: { ...accentOutline, boxShadow: vars.shadow.dialog, cursor: 'grabbing' },
  left: {
    border: `${BORDER_WIDTH} dashed ${vars.color.inkMuted}`,
    background: vars.color.surfaceSunken,
  },
  saving: {},
  moved: accentOutline,
} satisfies Record<EventMoveState, object>);

/** Title and time of the place left behind, muted. */
export const leftText = style({
  selectors: {
    [`${moveStates.left} > &`]: { color: vars.color.inkMuted },
  },
});

/** Line of an event being saved, its mark before its text. */
export const savingMeta = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
});

/** Text of an event being saved, cut with an ellipsis in a narrow day rather than out of the event. */
export const savingText = style({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Loading mark of an event being saved, 12 px. */
export const savingMark = style({
  flexShrink: 0,
  width: vars.space[3],
  height: vars.space[3],
  color: vars.color.accent,
});
