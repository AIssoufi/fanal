import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The form or the decision, its parts stacked 12 px apart; the buttons take the whole width. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Title of a decision made, in the `title` style of the titles of the cards. */
export const title = style({
  ...vars.text.title,
  margin: 0,
  color: vars.color.ink,
});

/** What happens next, in the soft ink color. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});
