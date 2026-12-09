import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * A link inside a text, in the accent color of the mockups (#0F6B60), darker on hover, and
 * underlined as the browser does.
 */
export const textLink = style({
  color: vars.color.accent,
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
  },
});

/**
 * Link of what to do next under the message of a callout, such as « Aller à la connexion » in
 * the Invitation mockup or « Retour à la connexion » in the SignupGoogle mockup: in the color of
 * the callout and in semibold, a touch target of `control-lg`; the 6 px above it of the
 * Invitation mockup take `space[2]`.
 */
export const calloutLink = style({
  ...vars.text.body,
  display: 'inline-flex',
  alignItems: 'center',
  alignSelf: 'flex-start',
  minHeight: vars.size.controlLg,
  marginTop: vars.space[2],
  fontWeight: FONT_WEIGHT.semibold,
  color: 'inherit',
});
