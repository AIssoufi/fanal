import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * « Aller à la connexion », in the color of the box and in semibold, a touch target of
 * `control-lg`; the 6 px above it of the mockup take `space[2]`.
 */
export const link = style({
  ...vars.text.body,
  display: 'inline-flex',
  alignItems: 'center',
  alignSelf: 'flex-start',
  minHeight: vars.size.controlLg,
  marginTop: vars.space[2],
  fontWeight: FONT_WEIGHT.semibold,
  color: 'inherit',
});
