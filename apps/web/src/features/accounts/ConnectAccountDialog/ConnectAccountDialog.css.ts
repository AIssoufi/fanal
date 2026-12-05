import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Spacing of the letters of « ÉTAPE 1 SUR 2 », from the mockup: no token sets it. */
const STEP_LABEL_LETTER_SPACING = '0.04em';

/** « ÉTAPE 1 SUR 2 » above the title, 12 px semibold, muted. */
export const stepLabel = style({
  ...vars.text.caption,
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
  letterSpacing: STEP_LABEL_LETTER_SPACING,
  color: vars.color.inkMuted,
});

/** The bars of the progress above the step, 20 px apart, which takes 16 px. */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});
