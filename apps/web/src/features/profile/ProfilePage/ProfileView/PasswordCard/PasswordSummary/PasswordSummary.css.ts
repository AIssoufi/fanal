import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Line and button, stacked; the 10 px gap of the mockup takes `space[3]`. */
export const summary = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** When the password last changed. */
export const info = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** "Modifier le mot de passe", as wide as its label. */
export const edit = style({
  alignSelf: 'flex-start',
});
