import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../styles/media';

/**
 * The dialog, as a panel that rises from the bottom of a phone screen, across its width, with its
 * top corners rounded, as the MobileDemo mockup draws it. The doubled class beats the size of the
 * dialog.
 */
export const dialog = style({
  '@media': {
    [PHONE_MEDIA]: {
      selectors: {
        '&&': {
          width: '100%',
          maxWidth: '100%',
          marginBlockEnd: 0,
          marginInline: 0,
          borderEndStartRadius: 0,
          borderEndEndRadius: 0,
        },
      },
    },
  },
});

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
 * « Aller à la connexion », on the left of the row of the actions, as « Changer de compte » of the
 * session expired dialog, while the dialog puts its actions on the right.
 */
export const goToLogin = style({
  marginInlineEnd: 'auto',
  textDecoration: 'none',
});
