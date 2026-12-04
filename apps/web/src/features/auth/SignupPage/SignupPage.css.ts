import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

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
