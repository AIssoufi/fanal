import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { CARD_MIN_WIDTH } from './constants';

/**
 * Column of the page, spaced by 20 px as the Drafts screen. From a tablet, its room: 32 px on top,
 * 40 px on the sides and at the bottom.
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

/** « 2 publications », above the list, as beside « À valider » in the Dashboard mockup. */
export const count = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Posts to review, side by side as the page allows, 12 px apart. */
export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${CARD_MIN_WIDTH}), 1fr))`,
  gap: vars.space[3],
});

/** A post of the list, as tall as the others of its row. */
export const item = style({
  display: 'flex',
  flexDirection: 'column',
});

/** « Tout est validé. Rien en attente. », in a dashed box, as in the Dashboard mockup. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[5]} ${vars.space[3]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface,
  textAlign: 'center',
  color: vars.color.inkMuted,
});
