import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA, TABLET_MEDIA } from '../../../styles/media';
import {
  ASIDE_COLUMN_BASIS,
  MAIN_COLUMN_BASIS,
  TABLET_PREVIEW_MAX_WIDTH,
  TIP_LABEL_LETTER_SPACING,
} from './constants';

/**
 * Column of the page, spaced by 24 px as in the Main mockup. From a tablet, its room: 32 px on
 * top, 40 px on the sides, and 48 px at the bottom, which takes `space[10]`. On a phone, the header
 * and the bar of the button run from edge to edge, around the content.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [PHONE_MEDIA]: { gap: 0, padding: 0 },
    [TABLET_MEDIA]: { padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}` },
  },
});

/**
 * The banner of a post sent back and the sections, under the header. On a phone, the 14 px of
 * room and of gap of the MobileCompose mockup take `space[4]`.
 */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  '@media': {
    [PHONE_MEDIA]: { gap: vars.space[4], padding: vars.space[4] },
  },
});

/** The sections and the preview, side by side when the room allows. */
export const columns = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
});

/** Sections of the post: accounts and text, 14 px apart on a phone (`space[4]`). */
export const main = style({
  flex: `3 1 ${MAIN_COLUMN_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  '@media': {
    [PHONE_MEDIA]: { gap: vars.space[4] },
  },
});

/** Preview and tip. */
export const aside = style({
  flex: `2 1 ${ASIDE_COLUMN_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Preview of a tablet, in place of the text, centered and no wider than 480 px. */
export const tabletPreview = style({
  alignSelf: 'center',
  width: '100%',
  maxWidth: TABLET_PREVIEW_MAX_WIDTH,
});

/** "CONSEIL", in the signal color. */
export const tipLabel = style({
  ...vars.text.caption,
  fontWeight: vars.text.label.fontWeight,
  letterSpacing: TIP_LABEL_LETTER_SPACING,
  color: vars.color.signal,
});

/** Text of the tip, in the muted color of the navigation. */
export const tipText = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.onNavMuted,
});
