import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { SECTION_MIN_HEIGHT } from './constants';

/**
 * A row of the list, 56 px high, a line under it but the last: its 16 px of room take
 * `space[4]`, its 14 px gap `space[4]`, its line #EEEFEC `surfaceSunken`.
 */
export const link = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  minHeight: SECTION_MIN_HEIGHT,
  padding: `0 ${vars.space[4]}`,
  color: vars.color.ink,
  textDecoration: 'none',
  selectors: {
    '&:not(:last-child)': { borderBottom: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}` },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: `calc(-1 * ${FOCUS_RING_OFFSET} - ${FOCUS_RING_WIDTH})`,
    },
  },
});

/** Icon before the text, in the soft ink. */
export const icon = style({
  flex: 'none',
  color: vars.color.inkSoft,
});

/**
 * Text of the section, 15 px: the 500 of the mockup, which no weight token holds, takes the
 * regular weight, as the entries of the sidebar.
 */
export const label = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.regular,
  flex: 1,
});

/** Number on the right, 13 px in the muted ink. */
export const count = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/**
 * Badge « 1 alerte », 12 px in semibold, on the light danger color: its 22 px of height take
 * `badgeSm` (24 px), its 8 px of room `space[2]`.
 */
export const alert = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  display: 'inline-flex',
  alignItems: 'center',
  height: vars.size.badgeSm,
  padding: `0 ${vars.space[2]}`,
  borderRadius: vars.radius.full,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});
