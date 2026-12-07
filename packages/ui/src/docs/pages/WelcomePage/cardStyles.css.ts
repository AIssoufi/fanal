import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import {
  BORDER_WIDTH,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '../../../styles/constants';

/** A card of the Accueil page that opens a page of the sidebar. */
export const linkCard = style({
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  boxSizing: 'border-box',
  padding: vars.space[4],
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
  color: vars.color.ink,
  textDecoration: 'none',
  selectors: {
    '&:hover': { borderColor: vars.color.borderStrong },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** Name of the page that the card opens, and its arrow. */
export const cardTitleRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** Name of the page that the card opens. */
export const cardTitle = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Arrow of the card. */
export const cardArrow = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
  color: vars.color.inkMuted,
});

/** What the page holds. */
export const cardText = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** A list of cards in a grid. */
export const cardGrid = style({
  display: 'grid',
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
