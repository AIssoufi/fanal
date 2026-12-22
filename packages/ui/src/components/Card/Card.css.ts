import { vars } from '@fanal/tokens';
import { createVar, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';
import type { CardTone } from './types';

// Color of the secondary texts of a card, set by its tone, so that the meta line of a dark card
// keeps its contrast, and so does the label of a CardStat inside it.
const mutedColor = createVar();

/** Frame of a card, by `tone`. */
export const cardRecipe = recipe({
  base: {
    vars: { [mutedColor]: vars.color.inkMuted },
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[4],
    padding: vars.space[6],
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.xl,
    background: vars.color.surface,
    color: vars.color.ink,
  },
  variants: {
    tone: {
      default: {},
      nav: {
        vars: { [mutedColor]: vars.color.onNavMuted },
        borderColor: vars.color.nav,
        background: vars.color.nav,
        color: vars.color.onNav,
      },
    } satisfies Record<CardTone, object>,
  },
});

/** Head of a card: the title on the left, the meta on the right. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: vars.space[3],
});

/**
 * Title of a card, in the `title` style. Focused by a script, with `titleRef`, it shows no ring:
 * it is not a control.
 */
export const title = style({
  ...vars.text.title,
  margin: 0,
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Secondary text of a card, whose color follows the tone of the card. */
export const meta = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: mutedColor,
});

/** Key figure of a card, in the `display-lg` style. */
export const stat = style({
  ...vars.text.displayLg,
});
