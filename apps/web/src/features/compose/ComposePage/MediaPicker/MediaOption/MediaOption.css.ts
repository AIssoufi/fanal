import { vars } from '@fanal/tokens';
import {
  DISABLED_OPACITY,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { IDLE_BADGE_INK_SHARE, OPTION_BORDER_WIDTH, OPTION_PICTURE_HEIGHT } from './constants';

/**
 * Media of the library, a toggle button: its picture, its name and its kind, outlined in the
 * accent color once chosen (MediaPicker mockup). Past the most media, the others are disabled.
 */
export const optionRecipe = recipe({
  base: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    width: '100%',
    padding: vars.space[2],
    border: `${OPTION_BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    background: vars.color.surface,
    color: vars.color.ink,
    textAlign: 'left',
    fontFamily: 'inherit',
    cursor: 'pointer',
    selectors: {
      '&:focus-visible': {
        outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
        outlineOffset: FOCUS_RING_OFFSET,
      },
      '&:disabled': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
    },
  },
  variants: {
    selected: {
      true: { borderColor: vars.color.accent },
      false: {},
    },
  },
});

/** Picture of the media, at the height of the mockup. */
export const picture = style({
  height: OPTION_PICTURE_HEIGHT,
  borderRadius: vars.radius.sm,
});

/** Name of the media, on one line, cut with an ellipsis. */
export const name = style({
  ...vars.text.label,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  paddingInline: vars.space[1],
});

/** Kind of the media and day of its upload: "Photo · 2 déc.". */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
  paddingInline: vars.space[1],
});

/** Rank of the media among the chosen ones, on its picture; a faint ring before it is chosen. */
export const badgeRecipe = recipe({
  base: {
    ...vars.text.caption,
    position: 'absolute',
    top: vars.space[3],
    right: vars.space[3],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    width: vars.size.badgeSm,
    height: vars.size.badgeSm,
    border: `${OPTION_BORDER_WIDTH} solid ${vars.color.surface}`,
    borderRadius: vars.radius.full,
    background: `color-mix(in srgb, ${vars.color.ink} ${IDLE_BADGE_INK_SHARE}, transparent)`,
    color: vars.color.onAccent,
    fontWeight: FONT_WEIGHT.bold,
  },
  variants: {
    selected: {
      true: { background: vars.color.accent },
      false: {},
    },
  },
});
