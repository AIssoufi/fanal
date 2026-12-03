import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** List of the icon gallery story. */
export const gallery = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[6],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** One icon of the gallery, with its name. */
export const galleryItem = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: vars.size.controlLg,
  color: vars.color.inkSoft,
  fontFamily: vars.text.caption.fontFamily,
  fontSize: vars.text.caption.fontSize,
  lineHeight: vars.text.caption.lineHeight,
});
