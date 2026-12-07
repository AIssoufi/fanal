import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../../styles/constants';

/** The principles, side by side. */
export const principles = style({
  display: 'flex',
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A principle, on the page background. */
export const principle = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[2],
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  background: vars.color.ground,
  color: vars.color.ink,
});

/** White square around the drawing. */
export const iconFrame = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.space[10],
  height: vars.space[10],
  borderRadius: vars.radius.md,
  background: vars.color.surface,
  color: vars.color.accent,
});

/** Drawing of the principle. */
export const icon = style({
  width: vars.space[5],
  height: vars.space[5],
});

/** Title of the principle. */
export const title = style({
  ...vars.text.bodyLg,
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
});

/** What the principle means. */
export const text = style({
  ...vars.text.label,
  margin: 0,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});
