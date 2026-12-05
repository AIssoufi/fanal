import { vars } from '@fanal/tokens';
import { globalStyle, style } from '@vanilla-extract/css';

import { hiddenOnPhone } from '../../../styles/visibility.css';

import { BELOW_DESKTOP_MEDIA, TABLET_ONLY_MEDIA } from '../../../styles/media';
import { ASIDE_COLUMN_BASIS, POSTS_COLUMN_BASIS } from './constants';

/** Columns of the figures on a tablet, which all fit on one row (TabletHome mockup). */
const TABLET_FIGURE_COLUMNS = 4;

/** The four figures on one row of a tablet, 12 px apart (`space[3]`), as in the TabletHome mockup. */
export const figures = style({
  '@media': {
    [TABLET_ONLY_MEDIA]: {
      gridTemplateColumns: `repeat(${String(TABLET_FIGURE_COLUMNS)}, minmax(0, 1fr))`,
      gap: vars.space[3],
    },
  },
});

// Each figure of a tablet takes 16 px of room (`space[4]`), as in the TabletHome mockup.
globalStyle(`${figures} > div`, {
  '@media': {
    [TABLET_ONLY_MEDIA]: { padding: vars.space[4] },
  },
});

/**
 * Leaves the box of a column out on a tablet or a phone, so that its cards line up with the rest
 * of the page, in the order the cards below give them.
 */
const UNBOXED = { '@media': { [BELOW_DESKTOP_MEDIA]: { display: 'contents' } } } as const;

/**
 * Columns under the figures, 24 px apart, which wrap on a narrow window. On a tablet or a phone,
 * the cards follow each other in the page instead (TabletHome and MobileHome mockups).
 */
export const columns = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
  ...UNBOXED,
});

/** Column of the posts, « Aujourd’hui » then « Cette semaine », 20 px apart. */
export const posts = style({
  display: 'flex',
  flex: `3 1 ${POSTS_COLUMN_BASIS}`,
  flexDirection: 'column',
  gap: vars.space[5],
  minWidth: 0,
  ...UNBOXED,
});

/** Column on the right, « À valider », « Comptes » and « Conseil », 16 px apart. */
export const aside = style({
  display: 'flex',
  flex: `2 1 ${ASIDE_COLUMN_BASIS}`,
  flexDirection: 'column',
  gap: vars.space[4],
  minWidth: 0,
  ...UNBOXED,
});

/**
 * Places a card on a tablet or a phone, where the columns leave their boxes out.
 *
 * @param order Place of the card after the figures and the banner.
 * @returns The class.
 */
function placeBelowDesktop(order: number): string {
  return style({ '@media': { [BELOW_DESKTOP_MEDIA]: { order } } });
}

/** « Aujourd’hui », first under the banner on a tablet or a phone. */
export const today = placeBelowDesktop(1);

/** « À valider », after « Aujourd’hui » on a tablet or a phone. */
export const pending = placeBelowDesktop(2);

/** « Cette semaine », last on a tablet, which a phone leaves out. */
export const week = `${placeBelowDesktop(3)} ${hiddenOnPhone}`;
