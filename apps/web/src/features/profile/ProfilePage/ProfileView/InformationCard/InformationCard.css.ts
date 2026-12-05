import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { FIELD_MIN_WIDTH } from './constants';

/** Grid of the fields, then the error of the card. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Fields side by side while they fit, from the Profile mockup. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(min(${FIELD_MIN_WIDTH}, 100%), 1fr))`,
  gap: vars.space[3],
});

/** The initials of Visiteur Démo and the line beside them, 16 px apart. */
export const photo = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
});

/** « Le compte de démonstration n’a pas de photo. », 13 px in the muted ink. */
export const noPhoto = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});
