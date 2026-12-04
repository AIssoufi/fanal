import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Column of the fields; the 18 px of the mockup between them take `space[4]`. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Group of the role cards, 8 px apart, without the frame of a fieldset. */
export const roles = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 0,
});

/** "Rôle", in the style of the labels of the fields. */
export const legend = style({
  ...vars.text.label,
  padding: 0,
  marginBottom: vars.space[2],
  color: vars.color.inkSoft,
});

/** Failure to try again, in the danger tint, above the buttons of the dialog. */
export const failure = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  padding: vars.space[3],
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});
