import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** « Rien de prévu ce jour-là. », in a dashed frame; its 16 px of room take `space[4]`. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: vars.space[4],
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  color: vars.color.inkMuted,
  textAlign: 'center',
});
