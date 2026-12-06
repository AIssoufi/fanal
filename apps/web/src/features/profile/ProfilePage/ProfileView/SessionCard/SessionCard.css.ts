import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Line of the session. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** « Se déconnecter » or « Quitter la démo », in danger outline, as wide as its label. */
export const logOut = style({
  alignSelf: 'flex-start',
});
