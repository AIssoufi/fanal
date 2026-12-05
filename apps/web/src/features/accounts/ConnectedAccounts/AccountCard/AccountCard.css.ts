import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style, styleVariants } from '@vanilla-extract/css';

/** Diameter of the dot of the status, 8 px as in the mockup. */
const STATUS_DOT_SIZE = vars.space[2];

/** Card of an account: white, 14 px of radius, 20 px inside, its parts 16 px apart. */
const cardBase = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  height: '100%',
  boxSizing: 'border-box',
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  borderStyle: 'solid',
  borderWidth: BORDER_WIDTH,
});

/**
 * Outline of the card: the border of the cards, or a warm one for an account to reconnect. The
 * mockup draws it in a tint without a token: the strong danger color, graphic only, takes it.
 */
export const card = styleVariants({
  connected: [cardBase, { borderColor: vars.color.border }],
  expired: [cardBase, { borderColor: vars.color.dangerStrong }],
});

/** Badge, then the name above the network and the handle, 12 px apart. */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name above its line, 2 px apart; it may shrink, and its name ends with an ellipsis. */
export const names = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Name of the account, 15 px semibold, on one line. */
export const name = style({
  ...vars.text.bodyLg,
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

/** « LinkedIn · Page entreprise », 12 px muted. */
export const meta = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  overflowWrap: 'anywhere',
});

/** Status line, 13 px semibold, with its dot 8 px before. */
const statusBase = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: 0,
});

/** Status of the account: green when connected, the danger text when it expired. */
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

/** Color of the dot: the accent when connected, the strong danger color when expired. */
export const dot = styleVariants({
  connected: [dotBase, { background: vars.color.accent }],
  expired: [dotBase, { background: vars.color.dangerStrong }],
});

/** The two counts side by side, 8 px apart. */
export const stats = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.space[2],
  margin: 0,
});

/** A count on the ground color, 10 px of radius, its label above it. */
export const stat = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  padding: `${vars.space[3]} ${vars.space[3]}`,
  borderRadius: vars.radius.md,
  background: vars.color.ground,
});

/** « Publiées en déc. », 12 px muted. */
export const statLabel = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** The count, 16 px bold. */
export const statValue = style({
  ...vars.text.title,
  margin: 0,
  fontWeight: FONT_WEIGHT.bold,
});

/** Actions of the card, 8 px apart. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  marginTop: 'auto',
});
