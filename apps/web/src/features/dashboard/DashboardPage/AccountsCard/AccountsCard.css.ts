import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** An account to reconnect, in the danger tint; its 12 px by 14 px of room take `space[3]` and `space[4]`. */
export const alert = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.md,
  background: vars.color.dangerTint,
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.regular,
});

/** Mark of the alert, at the top of the first line: 18 px in the mockup, the nearest token. */
export const icon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});

/** « Reconnecter », underlined in the color of the alert. */
export const reconnect = style({
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.semibold,
});

/** « 4 autres comptes connectés et à jour. » */
export const line = style({
  ...vars.text.label,
  margin: 0,
  color: vars.color.inkMuted,
  fontWeight: FONT_WEIGHT.regular,
});
