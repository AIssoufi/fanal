import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Card of the networks of the MobileStats mockup: 6 px of room on top and bottom (`space[2]`),
 * 16 px on the sides.
 */
export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: `${vars.space[2]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** One network: its badge, its name and interactions, then its rate, over a thin line. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[3]} 0`,
  selectors: {
    '&:not(:last-child)': {
      borderBottom: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
    },
  },
});

/** Name and interactions of the network. */
export const text = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the network. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Interactions of the network. */
export const interactions = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Interaction rate of the network. */
export const rate = style({
  ...vars.text.body,
  flex: 'none',
  fontWeight: FONT_WEIGHT.bold,
});

/** Text of a period without network. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  color: vars.color.inkMuted,
});
