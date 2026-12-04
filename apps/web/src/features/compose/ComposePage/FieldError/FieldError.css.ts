import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Error under a field, as the SystemFeedback mockup draws it: a caption in the danger color. */
export const error = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.danger,
});
