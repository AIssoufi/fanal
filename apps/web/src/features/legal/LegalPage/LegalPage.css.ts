import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { LEGAL_ARTICLE_MAX_WIDTH } from './constants';

/**
 * The article alone on a phone; from a tablet, the contents beside it, 40 px inside the page and
 * apart (the 48 px of the mockup take `space[10]`), both from the top.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  '@media': {
    [TABLET_MEDIA]: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'center',
      gap: vars.space[10],
      padding: vars.space[10],
    },
  },
});

/**
 * The article: on a phone, its parts 12 px apart and 20 px inside, 24 px at the bottom; from a
 * tablet, a white card of 720 px at most, 40 px inside (48 across take `space[10]`), its parts
 * 16 px apart (14 in the mockup).
 */
export const article = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  width: '100%',
  padding: `${vars.space[5]} ${vars.space[5]} ${vars.space[6]}`,
  '@media': {
    [TABLET_MEDIA]: {
      gap: vars.space[4],
      maxWidth: LEGAL_ARTICLE_MAX_WIDTH,
      padding: vars.space[10],
      border: `${BORDER_WIDTH} solid ${vars.color.border}`,
      borderRadius: vars.radius['2xl'],
      background: vars.color.surface,
    },
  },
});

/** Date of the texts, 12 px on a phone and 13 px from a tablet, in the muted ink. */
export const updated = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  '@media': {
    [TABLET_MEDIA]: { ...vars.text.label, fontWeight: 'normal' },
  },
});

/** Title of the page: 28 px on a phone, 36 px from a tablet, which take `display-xl`. */
export const title = style({
  ...vars.text.displayLg,
  margin: 0,
  '@media': {
    [TABLET_MEDIA]: vars.text.displayXl,
  },
});

/** Sentence under the title, 15 px in the soft ink. */
export const lead = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** A section, its heading and blocks as far apart as the parts of the article. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 'inherit',
  marginTop: vars.space[3],
});

/** Heading of a section; its 20 px in the display font take `display-md`. */
export const heading = style({
  ...vars.text.displayMd,
  margin: 0,
});

/** Foot of the article, under a line, 20 px above it; its two parts at each end. */
export const footer = style({
  ...vars.text.label,
  fontWeight: 'normal',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  gap: vars.space[3],
  marginTop: vars.space[3],
  paddingTop: vars.space[5],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  color: vars.color.inkMuted,
});

/** A part of the foot, a touch target of `control-lg`. */
export const footerItem = style({
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
});
