import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Title and the text under it, 6 px apart in the mockup, `space[2]`. */
export const heading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/**
 * Title of the step; the 28 px of the mockup take `display-lg`. It takes the focus when the step
 * replaces another, without the ring of a control, since it cannot be activated.
 */
export const title = style({
  ...vars.text.displayLg,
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
