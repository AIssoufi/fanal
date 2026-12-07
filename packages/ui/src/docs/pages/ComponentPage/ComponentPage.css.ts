import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Lines of the « Accessibilité » section, with their bullets. */
export const a11yList = style({
  ...vars.text.body,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  paddingLeft: vars.space[5],
  color: vars.color.inkSoft,
});
