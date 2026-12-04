import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { UPDATING_OPACITY } from './constants';

/**
 * Column of the page, spaced by 20 px as in the Drafts mockup. From a tablet, its room: 32 px on
 * top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: { padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}` },
  },
});

/** "4 brouillons", above the list. */
export const count = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** List of the drafts, dimmed while a new search or order loads. */
export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  selectors: {
    '&[aria-busy="true"]': { opacity: UPDATING_OPACITY },
  },
});

/** "Aucun brouillon ne correspond…", in a dashed box, as in the mockup. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[8]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  textAlign: 'center',
  color: vars.color.inkMuted,
});
