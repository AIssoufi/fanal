import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../../styles/media';
import { visuallyHiddenOnPhone } from '../../../../../styles/visibility.css';

/** The card, with the smaller frame of the MobileDemo mockup on a phone. */
export const card = style({
  '@media': {
    [PHONE_MEDIA]: { padding: vars.space[4], borderRadius: vars.radius.lg },
  },
});

/** Title of the card, in the style of the titles of the kit; out of sight on a phone. */
export const title = style([
  visuallyHiddenOnPhone,
  {
    ...vars.text.title,
    margin: 0,
  },
]);

/** The lock beside the sentence; the 10 px between them take `space[3]`. */
export const row = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  color: vars.color.inkSoft,
});

/** The lock, 18 px. */
export const icon = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
});

/** Why the account of the demo cannot do it. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});
