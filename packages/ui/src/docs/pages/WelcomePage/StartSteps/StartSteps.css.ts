import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';

/** The three steps, side by side. */
export const steps = style({
  display: 'flex',
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A step, a third of the row; a code wider than its step scrolls. */
export const step = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[3],
  minWidth: 0,
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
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

/** Code of the step, on the dark of the navigation. */
export const code = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  overflowX: 'auto',
  borderRadius: vars.radius.md,
  fontFamily: CODE_FONT_FAMILY,
  background: vars.color.nav,
  color: vars.color.onNav,
});
