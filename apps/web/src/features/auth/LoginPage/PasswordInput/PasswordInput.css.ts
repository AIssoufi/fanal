import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Field and the action of its label row, placed over that row. */
export const field = style({
  position: 'relative',
});

/** Action of the label row, such as "Mot de passe oublié ?", at the end of the row. */
export const labelAction = style({
  position: 'absolute',
  insetBlockStart: 0,
  insetInlineEnd: 0,
});

/** Input and the button that shows the password, drawn inside the input. */
export const control = style({
  position: 'relative',
  display: 'flex',
});

/** Input, which leaves room on its right for the button (56 px in the mockup). */
export const input = style({
  width: '100%',
  boxSizing: 'border-box',
  paddingInlineEnd: `calc(${vars.size.controlLg} + ${vars.space[3]})`,
});

/** Button that shows or hides the password, at the end of the input. */
export const toggle = style({
  position: 'absolute',
  insetBlockStart: 0,
  insetInlineEnd: 0,
});

/** Eye of the button, 20 px as in the mockup, as the icons of the icon buttons. */
export const eye = style({
  width: vars.space[5],
  height: vars.space[5],
});
