import { vars } from '@fanal/tokens';
import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../styles/constants';
import {
  DOC_PAGE_MAX_WIDTH_PX,
  EYEBROW_LETTER_SPACING,
  NARROW_DOC_PAGE_MAX_WIDTH_PX,
  STORYBOOK_DOCS_FRAME,
} from './constants';

/** The white page, 40 px around the text, as in the SbWelcome and SbColors mockups. */
export const page = style({
  display: 'flex',
  justifyContent: 'center',
  padding: vars.space[10],
  background: vars.color.surface,
  color: vars.color.ink,
  fontFamily: vars.font.sans,
});

// Storybook frames each documentation page with its own margins and a narrower width: the page
// draws its own.
globalStyle(`${STORYBOOK_DOCS_FRAME.wrapper}:has(${page})`, { padding: 0 });
globalStyle(`${STORYBOOK_DOCS_FRAME.content}:has(${page})`, { maxWidth: 'none' });

/** Base of the column of the page, 40 px between its sections. */
const articleBase = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[10],
  width: '100%',
});

/** The column of the page: 1040 px at most, or 1000 px for the page of a component. */
export const article = styleVariants({
  regular: [articleBase, { maxWidth: DOC_PAGE_MAX_WIDTH_PX }],
  narrow: [articleBase, { maxWidth: NARROW_DOC_PAGE_MAX_WIDTH_PX }],
});

/** Small capitals, title and lede of the page. */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** « Fondations » or « Guides » above the title, in small capitals of the accent. */
export const eyebrow = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  letterSpacing: EYEBROW_LETTER_SPACING,
  textTransform: 'uppercase',
  color: vars.color.accent,
});

/** Title of the page. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** Sentence under the title. */
export const lede = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});
