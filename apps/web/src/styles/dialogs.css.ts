import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from './media';

/**
 * Turns a dialog into a panel that rises from the bottom of a phone screen, across its width,
 * with its top corners rounded, as the MobileDemo and MobileTeamRoles mockups draw their
 * confirmations. The doubled class beats the size of the dialog.
 */
export const phoneSheet = style({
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
