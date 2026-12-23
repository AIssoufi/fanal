import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../../../styles/media';

/** Paragraphs of the dialog. */
export const lines = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** One paragraph. */
export const line = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Link drawn as a button, without its underline; across the screen of a phone. */
export const link = style({
  textDecoration: 'none',
  '@media': {
    [PHONE_MEDIA]: { width: '100%' },
  },
});
