import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { createVar, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { TABLET_MEDIA } from '../../../../styles/media';
import {
  BAR_MAX_HEIGHT,
  BAR_MAX_WIDTH,
  CHART_HEIGHT,
  PAST_BAR_OPACITY,
  PHONE_BAR_MAX_HEIGHT,
  PHONE_CHART_HEIGHT,
} from './constants';

/** Height of the highest bar, which the `style` of each bar multiplies by its share. */
export const barMaxHeight = createVar();

/**
 * Card of the chart: 16 px of room and 12 px between its parts on a phone (MobileStats mockup),
 * those of a card from a tablet. The doubled class wins over the card.
 */
export const card = style({
  selectors: {
    '&&': { gap: vars.space[3], padding: vars.space[4] },
  },
  '@media': {
    [TABLET_MEDIA]: {
      selectors: { '&&': { gap: vars.space[4], padding: vars.space[6] } },
    },
  },
});

/**
 * Title and step: "Interactions · par semaine" on one line on a phone; the step on the right
 * from a tablet.
 */
export const head = style({
  '@media': {
    [TABLET_MEDIA]: {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: vars.space[3],
    },
  },
});

/** "Interactions", 15 px on a phone and in the `title` style from a tablet. */
export const title = style({
  ...vars.text.bodyLg,
  display: 'inline',
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
  '@media': {
    [TABLET_MEDIA]: { ...vars.text.title, display: 'block' },
  },
});

/** " · " between the title and the step, only on a phone. */
export const separator = style({
  ...vars.text.bodyLg,
  whiteSpace: 'pre',
  color: vars.color.inkMuted,
  '@media': {
    [TABLET_MEDIA]: { display: 'none' },
  },
});

/** Step of the chart: "par semaine" after the title on a phone, "Par semaine" on the right. */
export const unit = style({
  ...vars.text.bodyLg,
  color: vars.color.inkMuted,
  textTransform: 'lowercase',
  '@media': {
    [TABLET_MEDIA]: {
      ...vars.text.label,
      fontWeight: FONT_WEIGHT.regular,
      textTransform: 'none',
    },
  },
});

/** Bars side by side on a baseline: 4 px apart on a phone, 10 px from a tablet (`space[3]`). */
export const figure = style({
  vars: { [barMaxHeight]: PHONE_BAR_MAX_HEIGHT },
  margin: 0,
  height: PHONE_CHART_HEIGHT,
  display: 'flex',
  alignItems: 'flex-end',
  gap: vars.space[1],
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  '@media': {
    [TABLET_MEDIA]: {
      vars: { [barMaxHeight]: BAR_MAX_HEIGHT },
      height: CHART_HEIGHT,
      gap: vars.space[3],
      paddingBottom: vars.space[1],
    },
  },
});

/** Column of a bar, with its value above it from a tablet. */
export const column = style({
  flex: 1,
  minWidth: 0,
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: vars.space[2],
});

/** Interactions of a bar, only from a tablet, as the mockups show them. */
export const value = style({
  ...vars.text.micro,
  display: 'none',
  color: vars.color.inkSoft,
  '@media': {
    [TABLET_MEDIA]: { display: 'block' },
  },
});

/**
 * Bar in the accent, the last one strong and the others light, as in the mockup. Its height comes
 * from its value, in its `style`.
 */
export const barRecipe = recipe({
  base: {
    width: '100%',
    maxWidth: BAR_MAX_WIDTH,
    borderRadius: `${vars.radius.xs} ${vars.radius.xs} 0 0`,
    background: vars.color.accent,
  },
  variants: {
    current: {
      true: {},
      false: { opacity: PAST_BAR_OPACITY },
    },
  },
});

/**
 * Labels under the bars: the first and the last at both ends on a phone, one under each bar from
 * a tablet, 8 px under the baseline.
 */
export const labels = style({
  display: 'flex',
  justifyContent: 'space-between',
  '@media': {
    [TABLET_MEDIA]: { gap: vars.space[3], marginTop: `calc(-1 * ${vars.space[2]})` },
  },
});

/** Day or week of a bar. */
export const label = style({
  ...vars.text.micro,
  display: 'none',
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
  selectors: {
    '&:first-child, &:last-child': { display: 'block' },
  },
  '@media': {
    [TABLET_MEDIA]: { display: 'block', flex: 1, minWidth: 0, textAlign: 'center' },
  },
});
