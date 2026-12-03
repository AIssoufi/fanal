import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Grid of the AccountChip README, `repeat(auto-fill, minmax(190px, 1fr))`: the 190 px minimum has
 * no token, so the story uses the sidebar width, the nearest size token.
 */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${vars.size.sidebarWidth}, 1fr))`,
  gap: vars.space[3],
});
