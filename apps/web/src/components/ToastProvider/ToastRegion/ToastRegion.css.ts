import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { TOAST_MAX_WIDTH, TOAST_REGION_Z_INDEX } from './constants';

/**
 * Notifications area, fixed above the pages: at the top of a phone screen, whose tab bar holds
 * the bottom, and in the bottom right corner from the tablet width, as the SystemFeedback mockup
 * says. Its toasts stack, the newest last; it lets clicks through where it has no toast.
 */
export const region = style({
  position: 'fixed',
  zIndex: TOAST_REGION_Z_INDEX,
  top: vars.space[4],
  insetInline: vars.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  pointerEvents: 'none',
  '@media': {
    [TABLET_MEDIA]: {
      top: 'auto',
      bottom: vars.space[6],
      left: 'auto',
      right: vars.space[6],
      width: `min(${TOAST_MAX_WIDTH}, calc(100vw - 2 * ${vars.space[6]}))`,
    },
  },
});

/** A toast of the area, which takes the clicks back. */
export const item = style({
  pointerEvents: 'auto',
});
