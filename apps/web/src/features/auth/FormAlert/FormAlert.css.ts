import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Error of a whole form, in the style of the field errors of the SystemFeedback mockup: the
 * danger text color, after an alert icon, in the `body` size of the form text.
 */
export const alert = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[2],
  margin: 0,
  color: vars.color.danger,
});

/** Alert icon, as high as a line of text, in the color of the text. */
export const icon = style({
  flex: 'none',
  width: vars.text.body.lineHeight,
  height: vars.text.body.lineHeight,
});
