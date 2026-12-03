import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BRAND_CONTENT_MAX_WIDTH } from '../constants';

/** Illustration, as wide as the panel up to the width of its texts, its height following. */
export const illustration = style({
  width: '100%',
  maxWidth: BRAND_CONTENT_MAX_WIDTH,
  height: 'auto',
});

/** Card of the lantern, in the accent color. */
export const accentCard = style({
  fill: vars.color.accent,
});

/** Light of the lantern and its label, in the signal color. */
export const light = style({
  fill: vars.color.signal,
});

/** Waves of the light, in the signal color. */
export const wave = style({
  stroke: vars.color.signal,
});

/** Card of a post, light on the dark panel; #F2F3F1 of the mockup takes `ground`. */
export const postCard = style({
  fill: vars.color.ground,
});
