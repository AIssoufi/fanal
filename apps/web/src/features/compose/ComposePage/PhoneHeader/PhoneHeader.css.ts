import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { PHONE_BAR_Z_INDEX } from '../constants';

/**
 * Bar across the top of the screen, on the surface, while the page scrolls under it: its 12 px by
 * 8 px of room take `space[3]` and `space[2]`, as its 8 px gap.
 */
export const header = style({
  position: 'sticky',
  top: 0,
  zIndex: PHONE_BAR_Z_INDEX,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[2]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** Ring of the focus of the link and the button. */
const focusRing = {
  outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
  outlineOffset: FOCUS_RING_OFFSET,
};

/** « Annuler », a link of 15 px in semibold, 44 px high for the finger. */
export const cancel = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
  padding: `0 ${vars.space[2]}`,
  color: vars.color.accent,
  textDecoration: 'none',
  selectors: { '&:focus-visible': focusRing },
});

/** « Nouvelle publication », 16 px in semibold. */
export const title = style({
  ...vars.text.title,
  margin: 0,
  color: vars.color.ink,
});

/**
 * « Aperçu », 44 px high, on the light accent once pressed: the #E6EEEC of the mockup takes the
 * nearest token, `accentTint`; its 10 px of room take `space[3]`.
 */
export const previewRecipe = recipe({
  base: {
    ...vars.text.bodyLg,
    fontWeight: FONT_WEIGHT.semibold,
    minHeight: vars.size.controlLg,
    padding: `0 ${vars.space[3]}`,
    border: 0,
    borderRadius: vars.radius.md,
    background: 'transparent',
    color: vars.color.ink,
    fontFamily: 'inherit',
    cursor: 'pointer',
    selectors: { '&:focus-visible': focusRing },
  },
  variants: {
    pressed: {
      true: { background: vars.color.accentTint },
      false: {},
    },
  },
});
