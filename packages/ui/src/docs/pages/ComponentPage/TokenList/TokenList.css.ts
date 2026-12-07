import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';

/** The pills, 8 px apart, on as many rows as needed. */
export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A token: its color dot, then its name, 24 px high (`badge-sm`, the 28 px drawn has no token). */
export const pill = style({
  ...vars.text.caption,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  height: vars.size.badgeSm,
  padding: `0 ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  fontFamily: CODE_FONT_FAMILY,
});

/** The light color of a color token, outlined so that white shows. */
export const dot = style({
  flexShrink: 0,
  boxSizing: 'border-box',
  width: vars.space[3],
  height: vars.space[3],
  borderRadius: vars.radius.full,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});
