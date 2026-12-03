import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Paragraph of a story, in the `body` style. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});

/** Paragraph of the dark card, in the muted color of the navigation. */
export const navText = style([text, { color: vars.color.onNavMuted }]);

/** A summary card as wide as its figure. */
export const statCard = style({
  width: 'fit-content',
});
