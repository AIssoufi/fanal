import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The light of the lantern, in the signal color. */
export const light = style({
  fill: vars.color.signal,
});

/** Inner wave of the signal; its #C4C8C2 takes `border-strong`, as the mockups README says. */
export const innerWave = style({
  stroke: vars.color.borderStrong,
});

/** Outer wave of the signal, fading into the ground. */
export const outerWave = style({
  stroke: vars.color.border,
});
