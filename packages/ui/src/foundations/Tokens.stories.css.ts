import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../styles/constants';

/** List of the tokens of one category. */
export const list = style({
  display: 'grid',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** One token: its sample, then its name and values. */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
});

/** Name and values of a token. */
export const meta = style({
  display: 'flex',
  flexDirection: 'column',
  color: vars.color.inkMuted,
  fontFamily: vars.text.caption.fontFamily,
  fontSize: vars.text.caption.fontSize,
  lineHeight: vars.text.caption.lineHeight,
});

/** Name of a token. */
export const name = style({
  color: vars.color.ink,
  fontWeight: vars.text.label.fontWeight,
});

/** Color sample; its background is set inline from the contract. */
export const swatch = style({
  flex: 'none',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.sm,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Spacing sample; its width is set inline from the contract. */
export const spacingBar = style({
  flex: 'none',
  height: vars.space[4],
  background: vars.color.accent,
});

/** Radius sample; its corner radius is set inline from the contract. */
export const radiusBox = style({
  flex: 'none',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  border: `${BORDER_WIDTH} solid ${vars.color.accent}`,
  background: vars.color.accentTint,
});
