import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { globalStyle, style } from '@vanilla-extract/css';

import { BELOW_DESKTOP_MEDIA, DESKTOP_MEDIA, TABLET_MEDIA } from '../../../../styles/media';

/**
 * The card; on a tablet or a phone, a plain section whose title and posts are 12 px apart (10 px
 * on a phone), which take `space[3]` (TabletHome and MobileHome mockups).
 */
export const card = style({
  '@media': {
    [BELOW_DESKTOP_MEDIA]: {
      selectors: {
        // Twice the class, to win over the style of the card whatever the order of the sheets.
        '&&': {
          gap: vars.space[3],
          padding: 0,
          border: 'none',
          background: 'none',
        },
      },
    },
  },
});

// On a tablet or a phone, the count follows the title, « À valider · 2 », instead of standing on
// the right; the head of the card is its first child.
globalStyle(`${card} > :first-child`, {
  '@media': {
    [BELOW_DESKTOP_MEDIA]: {
      justifyContent: 'flex-start',
      gap: vars.space[1],
    },
  },
});

/** « · 2 », in the size of the title but not its weight. */
export const compactCount = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.regular,
});

/** Posts to review, 12 px apart as in the mockup; two by two on a tablet (TabletHome mockup). */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  '@media': {
    [TABLET_MEDIA]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    [DESKTOP_MEDIA]: {
      display: 'flex',
    },
  },
});

/** « Tout est validé. Rien en attente. », in a dashed frame; its 20 px by 12 px of room. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[5]} ${vars.space[3]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  color: vars.color.inkMuted,
  textAlign: 'center',
  '@media': {
    [BELOW_DESKTOP_MEDIA]: { padding: vars.space[4] },
  },
});
