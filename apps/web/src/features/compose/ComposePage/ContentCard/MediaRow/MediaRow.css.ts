import { vars } from '@fanal/tokens';
import {
  BORDER_WIDTH_STRONG,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { MEDIA_TILE_SIZE } from './constants';

/** Row of the media under the text, inside the frame of the editor (Main mockup). */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[3],
  padding: `0 ${vars.space[4]} ${vars.space[4]}`,
  background: vars.color.surface,
});

/** Media of the post, in their order. */
export const tiles = style({
  display: 'contents',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** One media, a square of the Main mockup. */
export const tile = style({
  width: MEDIA_TILE_SIZE,
  height: MEDIA_TILE_SIZE,
  overflow: 'hidden',
  borderRadius: vars.radius.md,
});

/** Picture of a media, named for screen readers by the media. */
export const picture = style({
  display: 'block',
  width: '100%',
  height: '100%',
});

/** "Ajouter un média", a dashed square that opens the dialog. */
export const add = style({
  ...vars.text.caption,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[2],
  boxSizing: 'border-box',
  width: MEDIA_TILE_SIZE,
  height: MEDIA_TILE_SIZE,
  padding: 0,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
  color: vars.color.inkSoft,
  fontFamily: 'inherit',
  fontWeight: FONT_WEIGHT.semibold,
  textAlign: 'center',
  cursor: 'pointer',
  selectors: {
    '&:hover': { borderColor: vars.color.accent, color: vars.color.accentStrong },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});
