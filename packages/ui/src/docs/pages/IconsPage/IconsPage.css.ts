import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../constants';
import { ICON_CELL_MIN_WIDTH_PX } from './constants';

/** The search and the grid. */
export const catalog = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** The search field, no wider than a column of a form. */
export const search = style({ maxWidth: vars.size.sidebarWidth });

/** The grid of icons. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${String(ICON_CELL_MIN_WIDTH_PX)}px, 1fr))`,
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** An icon and its name. */
export const cell = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  color: vars.color.ink,
});

/** Name of the icon, as the code writes it. */
export const name = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkMuted,
});

/** Text shown when no icon matches. */
export const noMatch = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
