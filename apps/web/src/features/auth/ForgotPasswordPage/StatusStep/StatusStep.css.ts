import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Column of the step, centered; the 14 px of the mockup between its parts take `space[4]`. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[4],
  textAlign: 'center',
});

/**
 * Round mark of the icon, in the accent tint. Its 64 px take the closest size token, 44 px, as the
 * mark of the session expired dialog.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.accentTint,
  color: vars.color.accent,
});

/**
 * Title of the step; the 24 px of the mockup take `display-md`. It takes the focus when the step
 * replaces another, without the ring of a control, since it cannot be activated.
 */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Text under the title. */
export const description = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});
