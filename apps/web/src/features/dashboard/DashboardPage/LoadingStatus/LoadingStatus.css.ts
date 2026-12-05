import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { keyframes, style } from '@vanilla-extract/css';

import { REDUCED_MOTION_MEDIA } from '../../../../styles/media';
import { SPIN_DURATION } from './constants';

/** A full turn of the loading mark. */
const spin = keyframes({
  from: { transform: 'rotate(0deg)' },
  to: { transform: 'rotate(360deg)' },
});

/** The status, then « Réessayer » once the loading is slow, 12 px apart. */
export const status = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** « Chargement des données… », after its mark, 8 px apart. */
export const text = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  color: vars.color.inkSoft,
  fontWeight: FONT_WEIGHT.regular,
});

/** The loading mark, in the accent color, which turns unless the user asks for less motion. */
export const spinner = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
  color: vars.color.accent,
  animation: `${spin} ${SPIN_DURATION} linear infinite`,
  '@media': {
    [REDUCED_MOTION_MEDIA]: { animation: 'none' },
  },
});
