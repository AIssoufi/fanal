import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { CARD_MAX_WIDTH } from './constants';

/**
 * Sign-up page of the Signup mockup: the brand, then the card of the form, centered on the
 * ground; the 40 px and 24 px of the mockup on the space scale, 28 px between them as 24.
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

/** Card of the form, 32 px inside, its parts 20 px apart. */
export const card = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  width: '100%',
  maxWidth: CARD_MAX_WIDTH,
  padding: vars.space[8],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius['2xl'],
  background: vars.color.surface,
});

/** Title and the promise under it. */
export const heading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Title of the page; the 28 px of the mockup take `display-lg`. */
export const title = style({
  ...vars.text.displayLg,
  margin: 0,
});

/** Promise under the title. */
export const subtitle = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Fields, box and button of the form, as far apart as the parts of the card. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Button and what keeps it disabled. */
export const actions = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/**
 * Button of the form, as wide as the card. Disabled, it turns grey with dark text as in the
 * Signup mockup, rather than faded: #C4C8C2 takes `borderStrong` and #2B3035 `inkSoft`.
 */
export const submit = style({
  width: '100%',
  selectors: {
    '&:disabled': {
      borderColor: vars.color.borderStrong,
      background: vars.color.borderStrong,
      color: vars.color.inkSoft,
      opacity: 1,
    },
  },
});

/** What keeps the form from being sent, centered under the button. */
export const blocker = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  textAlign: 'center',
});

/** "Déjà un compte ?" and its link, centered at the bottom of the card. */
export const switchAccount = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
  textAlign: 'center',
});
