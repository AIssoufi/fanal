import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Round mark of the clock above the title, from the SessionExpired mockup. Its 48 px take the
 * closest size token, 44 px; its #FDF3DF and #6B4A00 have no token, so it takes `ground` and
 * `warning`, a color for drawings that suits this decorative icon.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.ground,
  color: vars.color.warning,
});

/** Column of the fields, as spaced as in the mockup. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/**
 * "Changer de compte", on the left of the row of the actions as in the mockup, while the dialog
 * puts its actions on the right.
 */
export const changeAccount = style({
  marginInlineEnd: 'auto',
  textDecoration: 'none',
});
