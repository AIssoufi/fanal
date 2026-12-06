import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Round mark of the arrows above the title, from the DemoAccess mockup: `surface-sunken` behind
 * the soft ink. Its 48 px take the closest size token, 44 px, as the mark of the session expired
 * dialog does.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/**
 * « Aller à la connexion », a link without its underline, beside « Rouvrir la démo »: both on the
 * right, the main action last, as the kit and the DemoAccess mockup place them.
 */
export const goToLogin = style({
  textDecoration: 'none',
});
