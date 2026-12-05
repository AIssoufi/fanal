import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Diameter of the dot of the status, 8 px as in the mockups. */
const STATUS_DOT_SIZE = vars.space[2];

/** Status line, 13 px semibold, with its dot 8 px before. */
const statusBase = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: 0,
});

/** Status of the account: green when connected, the danger text when it asks to be reconnected. */
export const status = styleVariants({
  connected: [statusBase, { color: vars.color.accentStrong }],
  expired: [statusBase, { color: vars.color.danger }],
});

/** Dot of the status, round. */
const dotBase = style({
  flex: 'none',
  width: STATUS_DOT_SIZE,
  height: STATUS_DOT_SIZE,
  borderRadius: vars.radius.full,
});

/** Color of the dot: the accent when connected, the strong danger color to reconnect. */
export const dot = styleVariants({
  connected: [dotBase, { background: vars.color.accent }],
  expired: [dotBase, { background: vars.color.dangerStrong }],
});
