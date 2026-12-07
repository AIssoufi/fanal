import { vars } from '@fanal/tokens';
import { globalStyle, style } from '@vanilla-extract/css';

import {
  BORDER_WIDTH,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '../../../../styles/constants';
import { STORYBOOK_FRAMED_STORY } from '../constants';
import { PREVIEW_STAGE_MIN_HEIGHT_PX, STORYBOOK_SOURCE_CLASS } from './constants';

/** The frame of the story, its bar and its code. */
export const frame = style({
  overflow: 'hidden',
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** The story, centered on the page ground. */
export const stage = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[3],
  minHeight: PREVIEW_STAGE_MIN_HEIGHT_PX,
  padding: vars.space[6],
  background: vars.color.ground,
});

// A story in a frame of its own, such as a dialog, takes the whole width of the stage.
globalStyle(`${stage} > ${STORYBOOK_FRAMED_STORY}`, { flex: '1 1 100%' });

/** The bar under the story: the theme on the left, the code button on the right. */
export const bar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  minHeight: vars.size.controlLg,
  padding: `0 ${vars.space[3]}`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** « Thème clair ». */
export const theme = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** « Afficher le code », in the accent, as a discreet button. */
export const codeButton = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: vars.size.controlLg,
  padding: `0 ${vars.space[3]}`,
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'transparent',
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.accent,
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** Drawing of the code button. */
export const codeIcon = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
});

/** The code of the story, under the bar. */
export const code = style({
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

// The code block of Storybook fills the bottom of the frame, without its own margins and corners.
globalStyle(`${code} > ${STORYBOOK_SOURCE_CLASS}`, {
  margin: 0,
  borderRadius: 0,
  boxShadow: 'none',
});
