import { themeValues, vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FOCUS_RING_WIDTH, FONT_WEIGHT } from '../../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../../constants';
import { INSET_FOCUS_RING_OFFSET } from './constants';

/** The block, on the dark of the navigation, right under the bar; it holds « Copier » in. */
export const block = style({
  position: 'relative',
  display: 'flow-root',
  background: vars.color.nav,
});

/**
 * « Copier », at the top right of the block. It floats, so a first line of code too long for the
 * room beside it wraps before it rather than running under it.
 */
export const copyButton = style({
  ...vars.text.label,
  float: 'right',
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  height: vars.size.controlLg,
  padding: `0 ${vars.space[4]}`,
  border: 0,
  background: 'transparent',
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.onNavMuted,
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: vars.color.onNav },
    // The accent of the light theme is too dark on the navigation; the one of the dark theme is
    // made for it.
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${themeValues.dark.color.accent}`,
      outlineOffset: INSET_FOCUS_RING_OFFSET,
    },
  },
});

/** Drawing of « Copier ». */
export const copyIcon = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
});

/**
 * The code, in the color of the surface: its long lines wrap, it never scrolls sideways. Selected,
 * as after a failed copy, it takes the accent of the light theme with the text made for it, in
 * both themes, as any text selected on the navigation (rule of the design system): the highlight
 * of the browser leaves the light text unreadable, and Safari darkens an opaque selection, which
 * leaves the dark text of the dark theme's pair unreadable in turn.
 */
export const code = style({
  ...vars.text.label,
  margin: 0,
  padding: `${vars.space[4]} ${vars.space[10]} ${vars.space[4]} ${vars.space[4]}`,
  fontFamily: CODE_FONT_FAMILY,
  fontWeight: FONT_WEIGHT.regular,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  color: vars.color.surface,
  selectors: {
    '&::selection': {
      background: themeValues.light.color.accent,
      color: themeValues.light.color.onAccent,
    },
  },
});
