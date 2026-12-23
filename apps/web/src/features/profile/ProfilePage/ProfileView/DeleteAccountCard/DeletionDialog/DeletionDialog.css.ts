import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../../../styles/media';

/** Lists and proof, one under the other. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Button of the foot, across the screen of a phone. */
export const action = style({
  '@media': {
    [PHONE_MEDIA]: { width: '100%' },
  },
});
