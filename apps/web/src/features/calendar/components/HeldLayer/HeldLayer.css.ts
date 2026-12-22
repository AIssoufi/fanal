import { style } from '@vanilla-extract/css';

/** Layer over the page while a post is held: it keeps the cursor of the drag everywhere. */
export const layer = style({
  position: 'fixed',
  inset: 0,
  zIndex: 1,
  cursor: 'grabbing',
});

/** The same over a place that refuses the post. */
export const refusedLayer = style({ cursor: 'not-allowed' });

/** Card of the post held, which the drag moves. */
export const card = style({
  position: 'absolute',
  display: 'flex',
  pointerEvents: 'none',
});
