import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/** Heading, fields and button of the step, 20 px apart as in the mockup. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Fields, button and error of the form, as far apart as the parts of the step. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/**
 * Line of the password rules under the new password, colored as in the mockup: muted while
 * nothing is typed, #0B4F47 (`accentStrong`) once the rules are met, #8A2B0C (`danger`) otherwise.
 */
export const rule = recipe({
  variants: {
    state: {
      empty: { color: vars.color.inkMuted },
      met: { color: vars.color.accentStrong },
      unmet: { color: vars.color.danger },
    },
  },
});

/** Button of the form, as wide as the card. */
export const submit = style({
  width: '100%',
});
