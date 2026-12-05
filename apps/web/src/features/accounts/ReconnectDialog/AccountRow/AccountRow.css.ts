import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Narrowest column of the names before the state goes to the next line, so that a name is not
 * cut on a phone; no token sets a width.
 */
const NAMES_MIN_WIDTH = '160px';

/**
 * Row of the account, inside the border of the cards, 12 px of radius: badge, names, then state,
 * 12 px apart. The 14 px inside of the mockup take `space[3]`, as the other boxes of the accounts.
 */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
  padding: vars.space[3],
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Name above its line, 2 px apart, which takes the room left, the state wrapping below it. */
export const names = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: NAMES_MIN_WIDTH,
});

/** Name of the account, 15 px semibold. */
export const name = style({
  ...vars.text.bodyLg,
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
  overflowWrap: 'anywhere',
});

/** « TikTok · @lumen.atelier », 12 px muted. */
export const meta = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  overflowWrap: 'anywhere',
});
