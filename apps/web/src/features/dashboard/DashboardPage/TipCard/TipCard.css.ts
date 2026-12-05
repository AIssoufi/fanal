import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TIP_LETTER_SPACING } from './constants';

/** The dark card, its title and text 8 px apart; `&&` outweighs the gap of the card. */
export const card = style({
  selectors: {
    '&&': { gap: vars.space[2] },
  },
});

/** « CONSEIL », in capitals of the signal color. */
export const title = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.signal,
  fontWeight: FONT_WEIGHT.semibold,
  letterSpacing: TIP_LETTER_SPACING,
  textTransform: 'uppercase',
});

/** The tip. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.onNav,
});
