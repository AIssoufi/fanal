import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Line of the session. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/**
 * "Se déconnecter", a secondary button in the danger color, as wide as its label. The #E3A58C of
 * its outline has no token: it takes `danger-strong`, with the agreement of Adam.
 */
export const logOut = style({
  alignSelf: 'flex-start',
  borderColor: vars.color.dangerStrong,
  color: vars.color.danger,
});
