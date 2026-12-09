import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Fields, buttons and error, stacked; the 10 px gap of the mockup takes `space[3]`. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/**
 * "Mettre à jour" (or "Enregistrer le mot de passe") and "Annuler", side by side; "Annuler" wraps
 * under the first one when the row is too narrow (écart #180).
 */
export const buttons = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});
