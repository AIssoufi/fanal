import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { MEDIA_HEIGHT } from './constants';

/** Content of the card, 16 px apart as in the Review mockup. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Text of the post, with its line breaks, in the large body style. */
export const text = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.ink,
  whiteSpace: 'pre-line',
  overflowWrap: 'anywhere',
});

/** First media of the post, 240 px high; the 10 px corners take `radius.md`. */
export const media = style({
  height: MEDIA_HEIGHT,
  borderRadius: vars.radius.md,
});

/** The counts of the text, one per network. */
export const counters = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});

/** « Voir l’aperçu par réseau », at its own width. */
export const preview = style({
  alignSelf: 'flex-start',
});
