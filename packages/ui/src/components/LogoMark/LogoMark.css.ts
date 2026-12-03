import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Outline of the lantern: ink on pages, on-nav on the navigation background. */
export const frame = styleVariants({
  default: { stroke: vars.color.ink },
  nav: { stroke: vars.color.onNav },
});

/** The flame, filled with the signal color, the light of the lantern. */
export const flame = style({
  fill: vars.color.signal,
  stroke: vars.color.signal,
});

/** The flame of an unlit lantern, a muted outline: the service is down (ServerError mockup). */
export const unlitFlame = style({
  fill: 'none',
  stroke: vars.color.inkMuted,
});

/** The rays around the lantern. */
export const rays = style({
  stroke: vars.color.signal,
});
