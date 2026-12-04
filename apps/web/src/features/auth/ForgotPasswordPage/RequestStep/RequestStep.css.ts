import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Heading, field and button of the step, 20 px apart as in the mockup. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Field, button and error of the form, as far apart as the parts of the step. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Button of the form, as wide as the card. */
export const submit = style({
  width: '100%',
});
