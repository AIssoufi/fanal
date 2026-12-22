import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Layer over the page while a post is held: it keeps the cursor of the drag everywhere. */
export const layer = style({
  position: 'fixed',
  inset: 0,
  zIndex: 1,
  cursor: 'grabbing',
});

/** The same over a place that refuses the post. */
export const refusedLayer = style({ cursor: 'not-allowed' });

/** Card of the post held, at the size it had in its day. */
export const card = style({
  position: 'absolute',
  display: 'flex',
  pointerEvents: 'none',
});

/** The event of the kit, as wide as its card. */
export const event = style({ flex: 1, minWidth: 0, boxSizing: 'border-box' });

/** Reason of a refusal, under the card: the card hides the slot it is held over. */
export const refusal = style({
  ...vars.text.micro,
  position: 'absolute',
  top: `calc(100% + ${vars.space[1]})`,
  left: 0,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  padding: `${vars.space[1]} ${vars.space[2]}`,
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.semibold,
  whiteSpace: 'nowrap',
});

/** Icon of the refusal, 16 px. */
export const refusalIcon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});
