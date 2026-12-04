import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { SEARCH_BASIS, SEARCH_MAX_WIDTH } from './constants';

/** Search on the left, orders on the right, aligned on their bottom. */
export const toolbar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: vars.space[3],
});

/** Search field, as wide as in the Drafts mockup. */
export const search = style({
  flex: `1 1 ${SEARCH_BASIS}`,
  maxWidth: SEARCH_MAX_WIDTH,
});
