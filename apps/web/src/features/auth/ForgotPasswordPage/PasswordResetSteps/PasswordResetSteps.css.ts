import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** "Retour à la connexion", centered at the bottom of the card. */
export const backToLogin = style({
  ...vars.text.body,
  margin: 0,
  textAlign: 'center',
});
