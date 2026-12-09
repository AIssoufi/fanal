import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../../../styles/media';

/** Fields, buttons and error, stacked; the 10 px gap of the mockup takes `space[3]`. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/**
 * "Mettre à jour" (or "Enregistrer le mot de passe") and "Annuler", side by side on a tablet or a
 * desktop. On a phone, both forms stack them across the form, the main one first, at the
 * `control-xl` height that the kit gives its buttons there (decision on #180).
 */
export const buttons = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  '@media': {
    [PHONE_MEDIA]: { flexDirection: 'column' },
  },
});
