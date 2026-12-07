import { vars } from '@fanal/tokens';
import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../../styles/constants';
import { STORYBOOK_FRAMED_STORY } from '../constants';
import type { VariantColumnCount } from '../types';
import { VARIANT_TILE_MIN_HEIGHT_PX } from './constants';

/** Base of the grid of the stories, 16 px apart. */
const gridBase = style({
  display: 'grid',
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Each number of columns of the grid, by itself. */
const COLUMN_COUNTS = { 1: 1, 2: 2, 3: 3, 4: 4 } as const satisfies Record<
  VariantColumnCount,
  VariantColumnCount
>;

/** The grid, in 1 to 4 columns of the same width. */
export const grid = styleVariants(COLUMN_COUNTS, (count) => [
  gridBase,
  { gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))` },
]);

/** A story and its name. */
export const item = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[2],
  minWidth: 0,
});

/** The story, centered on the page ground; a taller one makes its tile grow. */
export const tile = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: '100%',
  minHeight: VARIANT_TILE_MIN_HEIGHT_PX,
  padding: vars.space[2],
  borderRadius: vars.radius.lg,
  background: vars.color.ground,
});

// A story in a frame of its own, such as a dialog or a phone story, takes the whole tile.
globalStyle(`${tile} > ${STORYBOOK_FRAMED_STORY}`, { flex: '1 1 100%' });

/** Name of the story. */
export const name = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.semibold,
});
