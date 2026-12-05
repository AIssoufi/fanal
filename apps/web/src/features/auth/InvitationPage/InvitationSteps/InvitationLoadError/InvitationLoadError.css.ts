import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Mark, title, text and button, 16 px apart, aligned on the left as in the mockup. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[4],
});

/** Round alert mark on the danger tint; its 48 px take `control-lg`. */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** Title of the page, 24 px in the display font. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** That the link still works, in the soft ink. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** « Réessayer », as wide as the card. */
export const retry = style({
  width: '100%',
});
