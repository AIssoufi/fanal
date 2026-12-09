import { vars } from '@fanal/tokens';
import { MEDIA_EDGE_PX } from '@fanal/ui/styles';
import { createContainer, style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../../../styles/media';
import { BUTTONS_ROW_MIN_WIDTH_PX } from './constants';

/** The form, whose width decides whether its buttons fit side by side. */
const formContainer = createContainer();

/** Query of a form too narrow for its buttons side by side, under 340 px. */
const NARROW_FORM_QUERY = `${formContainer} (max-width: ${String(BUTTONS_ROW_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Fields, buttons and error, stacked; the 10 px gap of the mockup takes `space[3]`. */
export const form = style({
  containerName: formContainer,
  containerType: 'inline-size',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/**
 * "Mettre à jour" (or "Enregistrer le mot de passe") and "Annuler", side by side on one line. On a
 * phone (decision on #180), and wherever the form is narrower than 340 px, such as the side column
 * of a wide tablet or a small desktop (decision on #182), both forms stack them across the form,
 * the main one first, at the height that the kit gives its buttons on that screen.
 */
export const buttons = style({
  display: 'flex',
  gap: vars.space[2],
  '@media': {
    [PHONE_MEDIA]: { flexDirection: 'column' },
  },
  '@container': {
    [NARROW_FORM_QUERY]: { flexDirection: 'column' },
  },
});
