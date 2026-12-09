import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * « Réessayer », as wide as its label at the start of the callout, 8 px under the message as in
 * the SignupGoogle mockup.
 */
export const retry = style({
  alignSelf: 'flex-start',
  marginTop: vars.space[2],
});
