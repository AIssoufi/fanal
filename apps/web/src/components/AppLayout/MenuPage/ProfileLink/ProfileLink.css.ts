import { vars } from '@fanal/tokens';
import { FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * The card, on the navigation color: its 14 px of room take `space[4]`, its 12 px gap
 * `space[3]`, its 14 px corners `radius.xl`.
 */
export const link = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.xl,
  background: vars.color.nav,
  color: vars.color.onNav,
  textDecoration: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** The name and the line under it: the 2 px between them in the mockup take `space[1]`. */
export const texts = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** « Camille Roux », 16 px in semibold. */
export const name = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.semibold,
});

/** « Maison Lumen · Administrateur », 13 px in the muted color of the navigation. */
export const meta = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.onNavMuted,
});

/** Chevron on the right, in the muted color of the navigation. */
export const chevron = style({
  flex: 'none',
  color: vars.color.onNavMuted,
});
