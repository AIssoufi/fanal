import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The « G » of Google in its circle: 22 px in the Login mockup, `badge-sm` here. */
export const mark = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: vars.size.badgeSm,
  height: vars.size.badgeSm,
  borderRadius: vars.radius.full,
  border: `${BORDER_WIDTH_STRONG} solid ${vars.color.inkSoft}`,
  fontWeight: FONT_WEIGHT.bold,
});
