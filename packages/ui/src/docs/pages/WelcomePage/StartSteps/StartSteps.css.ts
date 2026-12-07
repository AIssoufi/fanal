import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';
import { STEP_CODE_MIN_WIDTH_PX, STEP_INTRO_WIDTH_PX } from './constants';

/** The three steps, one under the other. */
export const steps = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/**
 * A step, the whole width of the column: its number, title and sentence on the left, its code on
 * the right. Too narrow for both, it puts them above the code.
 */
export const step = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  columnGap: vars.space[6],
  rowGap: vars.space[3],
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Number, title and sentence of the step, 320 px wide at most. */
export const intro = style({
  display: 'flex',
  flex: `0 1 ${String(STEP_INTRO_WIDTH_PX)}px`,
  flexDirection: 'column',
  gap: vars.space[2],
  minWidth: 0,
});

/** Number and title of the step. */
export const heading = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Number of the step, in a round of the accent tint. */
export const number = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: vars.size.badgeSm,
  height: vars.size.badgeSm,
  borderRadius: vars.radius.full,
  fontWeight: FONT_WEIGHT.bold,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
});

/** Title of the step. */
export const title = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/** What the step does. */
export const text = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Code of the step, on the dark of the navigation: its long lines wrap, it never scrolls. */
export const code = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  flex: `1 1 ${String(STEP_CODE_MIN_WIDTH_PX)}px`,
  minWidth: 0,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  borderRadius: vars.radius.md,
  fontFamily: CODE_FONT_FAMILY,
  background: vars.color.nav,
  color: vars.color.onNav,
});
