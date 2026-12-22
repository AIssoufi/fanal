import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The event of the kit, as wide as its card. */
export const event = style({ flex: 1, minWidth: 0, boxSizing: 'border-box' });

/**
 * Reason of a refusal, by the card: the card hides the slot it is held over. The drag moves it from
 * the top left corner of the card (`placeRefusal`).
 */
export const refusal = style({
  ...vars.text.micro,
  position: 'absolute',
  top: 0,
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
