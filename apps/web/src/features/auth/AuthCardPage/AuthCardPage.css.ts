import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { AUTH_CARD_MAX_WIDTHS } from './constants';

/**
 * Page of the Signup and ForgotPassword mockups: the brand, then the card, centered on the
 * ground; the 40 px and 24 px of the mockups on the space scale, 28 px between them as 24.
 */
export const page = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[6],
  minHeight: '100dvh',
  paddingBlock: vars.space[10],
  paddingInline: vars.space[6],
  background: vars.color.ground,
  color: vars.color.ink,
});

/** Lantern and word Fanal, a link back to the sign-in, 44 px high to be a full touch target. */
export const brand = style({
  ...vars.text.wordmark,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  color: vars.color.ink,
  textDecoration: 'none',
});

/** Card of the content, 32 px inside, its parts 20 px apart, as wide as the mockup wants. */
export const card = recipe({
  base: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[5],
    width: '100%',
    padding: vars.space[8],
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius['2xl'],
    background: vars.color.surface,
  },
  variants: {
    width: {
      wide: { maxWidth: AUTH_CARD_MAX_WIDTHS.wide },
      narrow: { maxWidth: AUTH_CARD_MAX_WIDTHS.narrow },
    },
  },
});
