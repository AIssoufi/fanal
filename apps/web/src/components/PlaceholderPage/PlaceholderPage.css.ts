import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Room around the content of a page that its ticket has not built yet. */
export const page = style({
  padding: vars.space[8],
});

/** Title of the page, in the `display-lg` style. */
export const title = style({
  ...vars.text.displayLg,
  margin: 0,
  color: vars.color.ink,
});
